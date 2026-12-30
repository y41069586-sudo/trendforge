--!strict
--!native
-- How anything with legs walks. A foot stands on its spot while the body goes over
-- it, then it lifts, swings and lands where the body will be. Knees follow. How many
-- legs there are, how long they are and how fast the body goes decides the rest, so
-- an ant, a horse and a giant need no animation of their own.
local M = {}
local PI, TAU = math.pi, math.pi * 2

export type Leg = {
	name: string, front: boolean, side: number, late: number,
	points: { Vector3 }, long: { number }, length: number,
	foot: Vector3, sole: number, across: Vector3,
	pieces: { { index: number, segment: number } },
}
export type Foot = { at: Vector3, from: Vector3, swing: number, away: number, flat: Vector3? }
export type Gait = {
	legs: { Leg }, feet: { Foot }, clock: number, reach: number, hip: number, cycle: number, duty: number,
	last: CFrame?, speed: Vector3, turn: number, dip: number, sink: number, pitch: number, roll: number, air: number,
	going: boolean, landed: number, stride: number, most: number,
}

-- Reading a drawn leg ------------------------------------------------------
-- The two ends of a part along its longest side, none for what is no bone.
local function ends(offset: CFrame, size: Vector3): (Vector3?, Vector3?)
	local long = math.max(size.X, size.Y, size.Z)
	local mid = size.X + size.Y + size.Z - long - math.min(size.X, size.Y, size.Z)
	if long < mid * 1.5 then
		return nil, nil
	end
	local way = if long == size.X then offset.RightVector elseif long == size.Y then offset.UpVector else offset.LookVector
	return offset.Position - way * long / 2, offset.Position + way * long / 2
end
-- Half of what a part measures straight up, however it is turned.
local function half(offset: CFrame, size: Vector3): number
	return (math.abs(offset.RightVector.Y) * size.X + math.abs(offset.UpVector.Y) * size.Y + math.abs(offset.LookVector.Y) * size.Z) / 2
end
-- One leg out of its parts: a chain from the hip to the sole, bent where one long
-- part ends and the next begins. Whatever hangs on it goes with the nearest one.
function M.leg(name: string, hip: Vector3, parts: { { index: number, offset: CFrame, size: Vector3 } }): Leg
	local low, bottom = hip, hip.Y
	for _, p in parts do
		local h = half(p.offset, p.size)
		if p.offset.Y - h < bottom then
			bottom = p.offset.Y - h
			low = Vector3.new(p.offset.X, bottom, p.offset.Z)
		end
	end
	local all = math.max(0.1, (low - hip).Magnitude)
	local points: { Vector3 } = { hip }
	local used: { [number]: boolean } = {}
	while #points < 6 do
		local here = points[#points]
		local best, near, to: Vector3 = 0, all * 0.4, here
		for i, p in parts do
			local a, b = ends(p.offset, p.size)
			if a and b and not used[i] then
				local da, db = (a - here).Magnitude, (b - here).Magnitude
				local far = math.min(da, db)
				if far < near and math.max(da, db) > all * 0.12 then
					best, near, to = i, far, if da < db then b else a
				end
			end
		end
		if best == 0 then
			break
		end
		used[best] = true
		table.insert(points, to)
	end
	-- The chain has to come down to the ground, else the leg is one stiff piece.
	if #points == 1 or points[#points].Y - bottom > all * 0.3 then
		points = { hip, low }
	end
	local long, length = {}, 0
	for i = 1, #points - 1 do
		local a: Vector3, b: Vector3 = points[i], points[i + 1]
		long[i] = math.max(0.01, (b - a).Magnitude)
		length += long[i]
	end
	local pieces = {}
	for _, p in parts do
		local best, near = 1, math.huge
		for s = 1, #points - 1 do
			local a: Vector3, b: Vector3 = points[s], points[s + 1]
			local way = b - a
			local share = math.clamp((p.offset.Position - a):Dot(way) / math.max(1e-4, way:Dot(way)), 0, 1)
			local far = (p.offset.Position - a - way * share).Magnitude
			if far < near then
				best, near = s, far
			end
		end
		table.insert(pieces, { index = p.index, segment = best })
	end
	local foot = points[#points]
	local out = (foot - hip) * Vector3.new(1, 0, 1)
	-- The line a knee turns around: across the leg, for a leg straight down from left to right.
	local across = if out.Magnitude > all * 0.25 then out.Unit:Cross(Vector3.yAxis) else Vector3.xAxis
	return {
		name = name, front = name:match("^Arm") ~= nil, side = if name:sub(-1) == "L" then -1 else 1, late = 0,
		points = points :: { Vector3 }, long = long, length = length, foot = foot, sole = foot.Y - bottom, across = across, pieces = pieces,
	}
end

-- Steps --------------------------------------------------------------------
-- Which leg is how late, as a share of one full round. Slow walkers move one leg
-- after the other from behind, quick ones in two groups that hold each other up:
-- six legs on three, four legs on two across.
function M.order(legs: { { side: number, foot: Vector3 } }, quick: number): { number }
	local rows: { [number]: { number } } = { [-1] = {}, [1] = {} }
	for i, leg in legs do
		table.insert(rows[leg.side], i)
	end
	local out = table.create(#legs, 0)
	for side, row in rows do
		table.sort(row, function(a, b)
			return legs[a].foot.Z > legs[b].foot.Z
		end)
		local slow = if #row == 2 then 0.25 else 1 / 3
		local lag = slow + (0.5 - slow) * math.clamp(quick * 3, 0, 1)
		for n, i in row do
			out[i] = ((if side > 0 then 0.5 else 0) - lag * (n - 1)) % 1
		end
	end
	return out
end
-- Studs of one full round and the share of it a foot stands. Faster means longer
-- steps and shorter stands, not more trampling: at a run all feet leave the ground.
-- `reach` is how far a foot stands out or how high the hip is, whatever is more.
function M.cycle(reach: number, quick: number, load: number): (number, number)
	local duty = 0.72 - 0.34 * quick
	local stand = reach * (0.5 + 0.75 * quick) * (1 - 0.35 * load)
	return stand / duty, duty
end
-- 0 creeps, 1 runs. Bodies of any size look equally quick at the same share.
function M.quick(speed: number, reach: number): number
	return math.clamp(speed / math.max(0.1, reach * 6), 0, 1)
end
-- Whether a limb walks along: it is drawn down to the ground. Arms of an ant do.
function M.stands(leg: Leg): boolean
	return leg.foot.Y - leg.sole < leg.points[1].Y * 0.2
end
-- `size` is how large a body without any legs is, it hops by it.
function M.new(legs: { Leg }, size: number?): Gait
	local most = math.huge
	local reach, hip, feet = if #legs == 0 then math.max(0.5, (size or 2) * 0.7) else 0.3, 0, {}
	for i, leg in legs do
		local out = (leg.foot - leg.points[1]) * Vector3.new(1, 0, 1)
		reach = math.max(reach, out.Magnitude, leg.points[1].Y - leg.foot.Y + leg.sole)
		hip += leg.points[1].Y / #legs
		if #leg.points > 2 then
			-- A knee can only reach so far to the front and to the back.
			local way = leg.foot - leg.points[1]
			local free = math.sqrt(math.max(0, (leg.length * 0.96) ^ 2 - way.X ^ 2 - way.Y ^ 2)) - math.abs(way.Z)
			most = math.min(most, math.max(leg.length * 0.12, free) * 2)
		end
		feet[i] = { at = leg.foot, from = leg.foot, swing = -1, away = 0 }
	end
	return {
		legs = legs, feet = feet, clock = 0, reach = reach, hip = hip, cycle = reach, duty = 0.7,
		last = nil, speed = Vector3.zero, turn = 0, dip = 0, sink = 0, pitch = 0, roll = 0, air = 0,
		going = false, landed = 0, stride = 0, most = most,
	}
end
export type Ways = {
	air: boolean?, -- nothing under the feet
	load: number?, -- 0 to 1, what it carries
	weight: number?, -- 0 a feather, 1 a colossus
	raised: number?, -- 0 to 1, how far the front limbs do something else
	hop: boolean?, -- goes in jumps, for what has no legs, wings or fins
	ground: ((Vector3, Vector3) -> Vector3?)?, -- where the ground is under a spot
}
local function flat(v: Vector3, up: Vector3): Vector3
	return v - up * v:Dot(up)
end
-- One moment further. `base` is the place on the ground, front -z. Gives how the
-- body is held over its feet. Landed counts the feet that came down just now.
function M.step(g: Gait, base: CFrame, dt: number, ways: Ways): CFrame
	local up = base.UpVector
	local last = g.last or base
	local moved = base.Position - last.Position
	local fresh = g.last == nil or moved.Magnitude > math.max(9, g.reach * 4)
	g.last, g.landed = base, 0
	if fresh then
		for i, leg in g.legs do
			local f = g.feet[i]
			f.at, f.swing, f.away = base * leg.foot, -1, 0
		end
		g.speed, g.turn = Vector3.zero, 0
		return CFrame.identity
	end
	dt = math.clamp(dt, 1 / 240, 0.1)
	local load, weight = ways.load or 0, ways.weight or 0.4
	local before = g.speed
	local ease = 1 - math.exp(-dt * 14)
	g.speed += (flat(moved, up) / dt - g.speed) * ease
	local look = last:VectorToObjectSpace(base.LookVector)
	g.turn += (math.atan2(-look.X, -look.Z) / dt - g.turn) * ease
	local speed = g.speed.Magnitude
	-- Turning on the spot is walking too: the feet go round.
	local pace = speed + math.abs(g.turn) * g.reach * 0.8
	local quick = M.quick(pace, g.reach)
	local cycle, duty = M.cycle(g.reach, quick, load)
	cycle = math.min(cycle, g.most / duty)
	-- Legs follow no faster than they can, what has to go quicker takes longer steps.
	cycle = math.max(cycle, pace / ((4.2 - 2.2 * weight) * math.sqrt(math.clamp(3 / g.reach, 0.45, 1.6))))
	g.cycle, g.duty = cycle, duty
	local was = g.going
	g.going = pace > g.reach * 0.12
	local round = if g.going then cycle / math.max(pace, 0.01) else 0.55 + 0.35 * weight
	local hopping = ways.hop == true and #g.legs == 0
	local clock = g.clock
	if not hopping or g.going or clock > 0 then
		g.clock += dt / (if hopping then math.clamp(round, 0.3 + 0.2 * weight, 0.7) else round)
		if hopping and g.clock >= 1 then
			g.landed = 1
			g.clock = if g.going then g.clock % 1 else 0
		end
		g.clock %= 1
	end
	g.stride = duty * round
	local late = M.order(g.legs :: { any }, quick)
	if g.going and not was and #g.legs > 0 then
		-- Whoever sets off lifts a foot at once and does not wait for its turn.
		g.clock = (duty - late[1]) % 1
	end
	local swinging, standing = 0, 0
	for i, leg in g.legs do
		local f = g.feet[i]
		leg.late = late[i]
		local home = base * leg.foot
		if leg.front and (ways.raised or 0) > 0.5 then
			f.at, f.swing = home, -1
			continue
		end
		local phase = (g.clock + leg.late) % 1
		local slack = (flat(f.at - home, up)).Magnitude
		-- Where the body will be when this foot has done half of its stand.
		local function goal(rest: number): Vector3
			local ahead = if g.going then rest + g.stride / 2 else 0
			local yaw = math.clamp(g.turn * ahead, -0.7, 0.7)
			local way = flat(g.speed, up)
			local fast = way.Magnitude
			way *= rest + (if fast > 0.01 and g.going then math.min(g.stride / 2, math.min(g.reach * 1.1, g.most / 2) / fast) else 0)
			local spot = (base * CFrame.fromAxisAngle(Vector3.yAxis, yaw)) * leg.foot + way
			local ground = ways.ground and ways.ground(spot, up)
			return if ground then ground + up * leg.sole else spot
		end
		if ways.air then
			-- Nothing to stand on: legs hang, trail behind and reach down again.
			local hang = home - up * g.reach * 0.16 - flat(g.speed, up) * 0.03
			f.at = f.at:Lerp(hang, 1 - math.exp(-dt * 12)) + moved * math.exp(-dt * 12)
			f.swing = -1
		elseif f.swing < 0 then
			-- Stands. It leaves in its turn, or at once when the leg is pulled out straight.
			local due = phase >= duty and (g.going or slack > g.reach * 0.14)
			local taut = #leg.points > 2 and (f.at - base * leg.points[1]).Magnitude > leg.length * 0.97
			if due or taut or slack > g.reach * 1.25 then
				f.swing, f.from = 0, f.at
			end
		end
		if f.swing >= 0 then
			local long = math.max(0.07, (1 - duty) * round)
			f.swing = math.min(1, f.swing + dt / long)
			local s = f.swing
			local to = goal((1 - s) * long)
			-- Off quickly, down softly. Heavy ones lift slowly and set down hard.
			local along = s * s * (3 - 2 * s)
			local rise = math.sin(PI * s ^ (0.8 + 0.5 * weight))
			local high = g.reach * (0.16 + 0.16 * quick) * (1 - 0.4 * load)
			f.at = f.from:Lerp(to, along) + up * high * rise
			swinging += 1
			if s >= 1 then
				f.at, f.swing = to, -1
				g.landed += 1
			end
		else
			standing += 1
		end
	end
	-- The body: it hangs back when it starts, dives when it stops, leans into a curve,
	-- sinks under what it carries and gives way a little with every foot that lands.
	local push = base:VectorToObjectSpace((g.speed - before) / dt)
	local soft = 1 - math.exp(-dt * (11 - 6 * weight))
	local lean = math.clamp(push.Z / (g.reach * 40), -1, 1) * 9
	local curve = math.clamp(g.turn * speed / (g.reach * 40), -1, 1) * 9
	local legs = math.max(1, #g.legs)
	-- It crouches, jumps nose up, comes down nose first and gives way.
	local high, nose = 0, 0
	if hopping and not ways.air then
		local k = math.clamp((g.clock - 0.12) / 0.76, 0, 1)
		high = 4 * k * (1 - k) * g.reach * (0.3 + 0.3 * quick)
		nose = if k > 0 and k < 1 then math.cos(k * PI) * 11 else 0
	end
	local wide = if legs <= 2 then 1 else 0.35
	g.pitch += (lean - 5 * quick * (if legs <= 2 then 1 else 0.25) - g.pitch) * soft
	g.roll += (curve + (if g.going and #g.legs > 0 then math.sin(g.clock * TAU) * 3.2 * wide else 0) - g.roll) * soft
	local deep = -g.reach * (0.05 * quick + 0.1 * load)
	g.sink -= g.landed / legs * g.reach * (0.5 + 1.6 * weight) * (0.4 + quick)
	g.sink += (-(g.dip - deep) * 190 - g.sink * 17) * dt
	g.dip = math.clamp(g.dip + g.sink * dt, -g.reach * 0.3, g.reach * 0.15)
	return CFrame.new(0, g.dip + high, 0) * CFrame.Angles(math.rad(g.pitch + nose), 0, math.rad(g.roll))
end

-- Knees --------------------------------------------------------------------
-- Pulls the first `n` joints of a chain so that the last of them comes to `goal`.
local function reach(p: { Vector3 }, long: { number }, n: number, goal: Vector3, up: Vector3)
	local hip = p[1]
	for _ = 1, 6 do
		p[n] = goal
		for i = n - 1, 1, -1 do
			local d = p[i] - p[i + 1]
			p[i] = p[i + 1] + (if d.Magnitude > 1e-4 then d.Unit else up) * long[i]
		end
		p[1] = hip
		for i = 2, n do
			local d = p[i] - p[i - 1]
			p[i] = p[i - 1] + (if d.Magnitude > 1e-4 then d.Unit else -up) * long[i - 1]
		end
	end
	if n < #p then
		p[n + 1] = p[n] + (p[n + 1] - p[n]).Unit * long[n]
	end
end
-- Where every joint of a leg is while its foot stands at `goal`. `held` is the body
-- over its feet. A stiff leg moves up into the body instead of bending.
function M.bend(leg: Leg, held: CFrame, goal: Vector3): { Vector3 }
	local hip = held * leg.points[1]
	local n = #leg.points
	local rest = leg.foot - leg.points[1]
	local want = goal - hip
	local flatRest, flatWant = rest * Vector3.new(1, 0, 1), held:VectorToObjectSpace(want) * Vector3.new(1, 0, 1)
	-- Turn the drawn leg around the hip first, so its knee stays on top.
	local yaw = 0
	if flatRest.Magnitude > leg.length * 0.2 and flatWant.Magnitude > leg.length * 0.1 then
		yaw = math.atan2(flatRest.Z * flatWant.X - flatRest.X * flatWant.Z, flatRest:Dot(flatWant))
	end
	local turned = held.Rotation * CFrame.fromAxisAngle(Vector3.yAxis, yaw)
	local p: { Vector3 } = table.create(n) :: any
	for i = 1, n do
		p[i] = hip + turned * (leg.points[i] - leg.points[1])
	end
	if n == 2 then
		local way = if want.Magnitude > 0.01 then want.Unit else -held.UpVector
		p[2] = goal
		p[1] = goal - way * leg.long[1]
		return p
	end
	-- A leg drawn straight does not know which way to bend. Knees go to the front.
	local straight = (leg.foot - leg.points[1]).Magnitude > leg.length * 0.985
	if straight then
		local front = held.LookVector * leg.length * 0.06
		for i = 2, n - 1 do
			p[i] += front
		end
	end
	if want.Magnitude > leg.length * 0.995 then
		goal = hip + want.Unit * leg.length * 0.995
	end
	if n > 3 then
		-- The last piece is a foot: it keeps its slope and hangs, the knee does the work.
		local ankle = goal - turned * (leg.points[n] - leg.points[n - 1])
		local far, most = ankle - hip, (leg.length - leg.long[n - 1]) * 0.995
		reach(p, leg.long, n - 1, if far.Magnitude > most then hip + far.Unit * most else ankle, held.UpVector)
	end
	reach(p, leg.long, n, goal, held.UpVector)
	return p
end
-- How a bone lies: its start, its way and the line across the leg.
local function lay(a: Vector3, b: Vector3, across: Vector3): CFrame
	local way = if (b - a).Magnitude > 1e-4 then (b - a).Unit else -Vector3.yAxis
	local x = across - way * across:Dot(way)
	x = if x.Magnitude > 1e-3 then x.Unit else (if math.abs(way.X) < 0.9 then Vector3.xAxis else Vector3.zAxis)
	x = (x - way * x:Dot(way)).Unit
	return CFrame.fromMatrix(a, x, way, x:Cross(way))
end
-- What each bone of a leg does to the parts drawn on it, in the world.
function M.bones(leg: Leg, held: CFrame, joints: { Vector3 }): { CFrame }
	local out = {}
	local n = #joints
	local to = held:VectorToObjectSpace(joints[n] - joints[1]) * Vector3.new(1, 0, 1)
	local rest = (leg.foot - leg.points[1]) * Vector3.new(1, 0, 1)
	local across = held:VectorToWorldSpace(leg.across)
	if rest.Magnitude > leg.length * 0.25 and to.Magnitude > leg.length * 0.05 then
		across = held:VectorToWorldSpace(to.Unit:Cross(Vector3.yAxis))
	end
	for i = 1, n - 1 do
		out[i] = lay(joints[i], joints[i + 1], across) * lay(leg.points[i], leg.points[i + 1], leg.across):Inverse()
	end
	return out
end
-- The parts of the legs were exchanged for others: `went` says where each one is now.
function M.moved(legs: { Leg }, went: { [number]: { number } })
	for _, leg in legs do
		local now = {}
		for _, piece in leg.pieces do
			for _, index in went[piece.index] or {} do
				table.insert(now, { index = index, segment = piece.segment })
			end
		end
		leg.pieces = now
	end
end
return M
