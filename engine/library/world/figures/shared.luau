--!strict
--!native
-- Figures with bones: reads sculpted meshes and knows how anything moves, from
-- the names of its bones alone. Pure numbers, so films and the game look alike.
local M = {}
local sin, cos, abs, max, min, exp, floor = math.sin, math.cos, math.abs, math.max, math.min, math.exp, math.floor
local PI, TAU = math.pi, math.pi * 2

export type Bone = { name: string, parent: number, at: { number }, side: number, role: string, back: boolean, posed: boolean? }
export type Mesh = {
	bone: number, material: string, clear: number, thin: boolean, low: { number }, high: { number },
	at: { number }, normal: { number }, color: { number }, faces: { number },
}
export type Figure = { bones: { Bone }, meshes: { Mesh }, moves: { any }, stiff: boolean }
-- x,y,z in studs, degrees around x,y,z, one factor for the size.
export type Turn = { number }
export type Pose = { root: Turn, wide: number, tall: number, bones: { [string]: Turn } }

-- Reading ------------------------------------------------------------------
local letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local values = table.create(256, 0)
for i = 1, 64 do
	values[letters:byte(i) + 1] = i - 1
end
function M.bytes(text: string, rest: (() -> ())?): buffer
	local full = #text // 4
	local size = full * 3 - (if text:sub(-2) == "==" then 2 elseif text:sub(-1) == "=" then 1 else 0)
	local out = buffer.create(max(size, 1))
	for i = 0, full - 1 do
		local a, b, c, d = text:byte(i * 4 + 1, i * 4 + 4)
		local v = bit32.bor(bit32.lshift(values[a + 1], 18), bit32.lshift(values[b + 1], 12), bit32.lshift(values[c + 1], 6), values[d + 1])
		local at = i * 3
		buffer.writeu8(out, at, bit32.rshift(v, 16))
		if at + 1 < size then
			buffer.writeu8(out, at + 1, bit32.band(bit32.rshift(v, 8), 255))
		end
		if at + 2 < size then
			buffer.writeu8(out, at + 2, bit32.band(v, 255))
		end
		if rest and i % 4000 == 3999 then
			rest()
		end
	end
	return out
end
local roles = {
	Body = "body", Head = "head", Jaw = "jaw",
	Arm = "arm", Claw = "arm", Hand = "arm",
	Wing = "wing", Up = "wing", Tip = "tip", Low = "tip",
	Leg = "leg", Legs = "leg", Foot = "leg", Shin = "shin",
	Tail = "tail", Fluke = "fluke", Fin = "fin",
	Horn = "top", Ear = "top", Crest = "top", Hair = "top", Eye = "top",
	Prop = "spin", Wheel = "wheel", Halo = "spin", Rotor = "spin",
	Lid = "lid", Door = "door",
	Flag = "loose", Cape = "loose", Cloth = "loose", Crown = "loose",
}
-- "LegFL" is the front left leg. Which side it is on says its place.
function M.role(name: string): (string, boolean)
	if name:match("^Shell[1-9]$") then
		return "shell", false
	end
	if roles[name] then
		return roles[name], false
	end
	local base = name:gsub("[LR]$", "")
	if roles[base] then
		return roles[base], false
	end
	local pair = base:gsub("[FB]$", "")
	return roles[pair] or "part", base:sub(-1) == "B" and roles[pair] ~= nil
end
-- With LegML and LegMR in the middle there are six: the middle goes against the
-- front and the back, so three always hold the body.
local function six(bones: { Bone })
	local mid = false
	for _, b in bones do
		mid = mid or b.name:match("^LegM[LR]$") ~= nil
	end
	for _, b in if mid then bones else {} do
		if b.name:match("^Leg[FMB][LR]$") then
			b.role, b.back = "leg", b.name:sub(4, 4) == "M"
		end
	end
end
-- Layout of the numbers: see pack() in scripts/sculpt.py.
-- Without data only bones and boxes are read, enough for meshes that are uploaded.
function M.read(data: buffer?, head: any, rest: (() -> ())?): Figure
	local bones: { Bone } = {}
	for _, b in head.bones do
		local role, back = M.role(b[1])
		table.insert(bones, {
			name = b[1], parent = b[2], at = { b[3], b[4], b[5] },
			side = if b[3] > 0.01 then 1 elseif b[3] < -0.01 then -1 else 0,
			role = role, back = back, posed = head.posed == true or nil,
		})
	end
	six(bones)
	local meshes: { Mesh } = {}
	local p = 0
	for _, m in head.meshes do
		local n, count = m.points, m.faces
		local mesh: Mesh = {
			bone = m.bone, material = m.material, clear = m.clear or 0, thin = m.thin == true, low = m.low, high = m.high,
			at = table.create(n * 3) :: { number }, normal = table.create(n * 3) :: { number },
			color = table.create(n * 3) :: { number }, faces = table.create(count * 3) :: { number },
		}
		for i = 1, if data then n else 0 do
			for axis = 1, 3 do
				local low, high = m.low[axis], m.high[axis]
				table.insert(mesh.at, low + (high - low) * buffer.readu16(data :: buffer, p) / 65535)
				p += 2
			end
			for _ = 1, 3 do
				table.insert(mesh.normal, buffer.readi8(data :: buffer, p) / 127)
				p += 1
			end
			for _ = 1, 3 do
				table.insert(mesh.color, buffer.readu8(data :: buffer, p) / 255)
				p += 1
			end
			if rest and i % 800 == 0 then
				rest()
			end
		end
		for _ = 1, if data then count * 3 else 0 do
			table.insert(mesh.faces, buffer.readu16(data :: buffer, p) + 1)
			p += 2
		end
		table.insert(meshes, mesh)
	end
	return { bones = bones, meshes = meshes, moves = head.moves or {}, stiff = head.stiff == true }
end
-- A finish covers the whole figure. Light and dark of its drawing stay.
local golds = { { 0.42, 0.24, 0.03 }, { 0.8, 0.5, 0.07 }, { 1, 0.75, 0.18 }, { 1, 0.93, 0.62 } }
function M.coat(coat: string?, r: number, g: number, b: number, tall: number): (number, number, number)
	local light = r * 0.3 + g * 0.59 + b * 0.11
	if coat == nil or light < 0.12 or light > 0.985 then
		return r, g, b
	end
	if coat == "Golden" then
		local t = min(light * 3, 2.999)
		local a, c = golds[floor(t) + 1], golds[floor(t) + 2]
		t %= 1
		return a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t, a[3] + (c[3] - a[3]) * t
	elseif coat == "Crystal" then
		return 0.35 + light * 0.6, 0.72 + light * 0.28, 1
	elseif coat == "Midnight" then
		return 0.05 + light * 0.45, 0.03 + light * 0.18, 0.12 + light * 0.75
	end
	-- Prismatic: the rainbow runs over it from the feet to the head.
	local h = (tall * 5 + light) % 6
	local x = 1 - abs(h % 2 - 1)
	local c = if h < 1 then { 1, x, 0 } elseif h < 2 then { x, 1, 0 } elseif h < 3 then { 0, 1, x } elseif h < 4 then { 0, x, 1 } elseif h < 5 then { x, 0, 1 } else { 1, 0, x }
	return 0.35 * light + c[1] * 0.65, 0.35 * light + c[2] * 0.65, 0.35 * light + c[3] * 0.65
end
-- An uploaded mesh keeps its own colours, a finish lies over them as one tone.
local tints: { [string]: { number } } = {
	Golden = { 1, 0.77, 0.24 }, Crystal = { 0.59, 0.88, 1 }, Midnight = { 0.38, 0.29, 0.75 }, Prismatic = { 1, 0.51, 0.86 },
}
function M.tint(coat: string?): (number, number, number)
	local t = coat and tints[coat] or { 1, 1, 1 }
	return t[1], t[2], t[3]
end
function M.finish(coat: string?, material: string): string
	if material ~= "SmoothPlastic" and material ~= "Plastic" then
		return material
	end
	return if coat == "Golden" then "Metal" elseif coat == "Crystal" then "Glass" elseif coat == "Prismatic" then "Neon" else material
end

-- Moving -------------------------------------------------------------------
local function clamp(v: number, a: number, b: number): number
	return max(a, min(b, v))
end
local function smooth(a: number, b: number, v: number): number
	local t = clamp((v - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end
-- Shoots past the goal and swings in.
function M.spring(t: number, speed: number, calm: number): number
	return if t <= 0 then 0 else 1 - exp(-calm * t) * cos(speed * t)
end
-- Draws back, snaps forward, swings out: -1 to 1 to 0 while k goes from 0 to 1.
local function strike(k: number, ready: number): number
	if k < ready then
		return -smooth(0, ready, k)
	elseif k < ready + 0.1 then
		return -1 + 2.15 * smooth(ready, ready + 0.1, k)
	end
	local late = (k - ready - 0.1) / (0.9 - ready)
	return 1.15 * (1 - smooth(0, 1, late)) * cos(late * 5)
end
local function arch(k: number): number
	return sin(clamp(k, 0, 1) * PI)
end

-- Who stands, sits or waits looks at whoever comes near, as far as a neck turns.
-- x, y and z lead from the head to the other one, seen by the figure (front -z).
-- Without anybody in sight the head goes back to where it was.
function M.regard(act: string, x: number, y: number, z: number, reach: number): (number, number)
	local flat = math.sqrt(x * x + z * z)
	if not M.minds[act] or flat > reach or flat < 0.2 then
		return 0, 0
	end
	local yaw = math.deg(math.atan2(-x, -z))
	-- Nobody has eyes in the back.
	if math.abs(yaw) > 115 then
		return 0, 0
	end
	return clamp(yaw, -62, 62), clamp(math.deg(math.atan2(y, flat)), -28, 28)
end
M.minds = { idle = true, sit = true, guard = true }
M.nod = 0.7
-- since: seconds since it was spoken to or met somebody, it nods then.
function M.heed(out: Pose, bones: { Bone }, yaw: number, pitch: number, since: number)
	if since >= 0 and since < M.nod then
		pitch -= 17 * arch(since / M.nod)
	end
	if yaw == 0 and pitch == 0 then
		return
	end
	for _, b in bones do
		local f = out.bones[b.name]
		if b.role == "head" and f then
			local own = 1 - math.min(1, math.abs(yaw) / 20)
			f[4], f[5] = f[4] * own + pitch, f[5] * own + yaw
			return
		end
	end
end
-- Seconds of what happens once. Everything else goes on until something new comes.
M.once = {
	attack = 0.6, slam = 1.1, cast = 1.1, hurt = 0.4, cheer = 1.6, roar = 1.7, jump = 0.8,
	appear = 0.9, die = 1.1, wave = 1.5, eat = 1.5, shake = 0.7, spin = 0.8, look = 2.2,
} :: { [string]: number }
M.always = { "idle", "walk", "run", "fly", "swim", "hop", "sneak", "sleep", "sit", "dance", "guard", "open" }

-- How something without orders moves along: on legs, wings, fins or in hops.
function M.way(bones: { Bone }): string
	local has: { [string]: boolean } = {}
	for _, b in bones do
		has[b.role] = true
		has.posed = has.posed or b.posed == true
	end
	-- Whoever was sculpted sitting has no knees to turn and stays seated, also in a
	-- plane that flies.
	if has.posed and has.leg and not has.shin then
		return "rest"
	end
	return if has.leg then "walk" elseif has.wing then "fly" elseif has.fin or has.fluke or has.tail then "swim" else "hop"
end

-- Which part of the draft speaks for a bone when a game moves the draft limb by
-- limb: the one nearest to the middle of what the bone carries. Drafts have large
-- heads and short legs, so heights count as shares of the whole.
function M.leaders(bones: { Bone }, meshes: { any }, spots: { { number } }): { [number]: number }
	local tall, top = 0.1, 0.1
	local boxes: { [number]: { number } } = {}
	for _, m in meshes do
		local at = bones[m.bone].at
		local b = boxes[m.bone] or { 1e9, 1e9, 1e9, -1e9, -1e9, -1e9 }
		for i = 1, 3 do
			b[i], b[i + 3] = min(b[i], at[i] + m.low[i]), max(b[i + 3], at[i] + m.high[i])
		end
		boxes[m.bone] = b
		tall = max(tall, b[5])
	end
	for _, s in spots do
		top = max(top, s[2])
	end
	local out: { [number]: number } = {}
	for bone, b in boxes do
		local best = 1e9
		for i, s in spots do
			local far = 0
			for axis = 1, 3 do
				local at = if axis == 2 then s[2] * tall / top else s[axis]
				local half = max(0.05, (b[axis + 3] - b[axis]) / 2)
				far += ((at - (b[axis] + b[axis + 3]) / 2) / half) ^ 2
			end
			if far < best then
				best, out[bone] = far, i
			end
		end
	end
	return out
end
-- A thing holds still, whatever happens around it.
function M.stiff(bones: { Bone }): Pose
	local out: Pose = { root = { 0, 0, 0, 0, 0, 0, 1 }, wide = 1, tall = 1, bones = {} }
	for _, b in bones do
		out.bones[b.name] = { 0, 0, 0, 0, 0, 0, 1 }
	end
	return out
end
local function habits(out: Pose, moves: { any }, t: number)
	for _, own in moves do
		local f = out.bones[own.bone]
		if f then
			local v = if own.kind == "spin" then (t * own.speed) % 360 else sin(t * own.speed + (own.phase or 0)) * own.by
			if own.move then
				f[own.move] += v
			else
				f[3 + (own.axis or 1)] += v
			end
		end
	end
end
M.habits = habits

-- Steps that hold the ground. A foot goes back as fast as the body goes forward
-- while it stands, and only in the air it swings to the front. Gives where the leg
-- is, 1 in front to -1 behind, and how far it is lifted.
local function tread(own: number, duty: number): (number, number)
	local k = (own / TAU) % 1
	if k < duty then
		return 1 - 2 * k / duty, 0
	end
	local s = (k - duty) / (1 - duty)
	return -cos(s * PI), sin(s * PI)
end
M.tread = tread
-- Degrees a leg swings to each side and the share of a round it stands. Quicker
-- means longer steps, at a run both feet are in the air for a moment.
function M.gait(act: string, fast: number): (number, number)
	if act == "sneak" then
		return 20, 0.7
	elseif act == "run" then
		return 40 + 12 * fast, 0.42 - 0.06 * fast
	end
	return 24 + 16 * fast, 0.64 - 0.12 * fast
end
-- Radians of the gait for each stud somebody goes, so no foot slides. Long legs
-- step slower than short ones without being told.
function M.rate(bones: { Bone }, act: string, fast: number, tall: number): number
	local hip, n = 0, 0
	for _, b in bones do
		if b.role == "leg" then
			hip += b.at[2]
			n += 1
		end
	end
	if n == 0 or hip <= 0 then
		return 3.6 / max(1, tall)
	end
	local wide, duty = M.gait(act, fast)
	return TAU * duty / max(0.1, 2 * hip / n * sin(math.rad(wide)))
end

-- Degrees a wheel turned after so many studs. Its axle lies as high as it is wide.
function M.roll(gone: number, radius: number): number
	return -math.deg(gone / max(0.1, radius)) % 360
end

export type Moment = {
	act: string,
	t: number, -- seconds, runs for ever
	since: number, -- seconds since this act began
	step: number, -- radians of the gait, grows with the way that was made
	fast: number, -- 0 to 1
	gone: number?, -- studs it rolled forward, less than 0 backwards
}
function M.pose(bones: { Bone }, moves: { any }, m: Moment): Pose
	local act, t, step, fast = m.act, m.t, m.step, m.fast
	local long = M.once[act]
	local k = if long then clamp(m.since / long, 0, 1) else 0
	local root: Turn = { 0, 0, 0, 0, 0, 0, 1 }
	local press = 0 -- above 0 flat and wide, below 0 tall and thin
	local lean, nod, arms, spread, jaw, flap, tail = 0, 0, 0, 0, 0, 0, 0
	local going = act == "walk" or act == "run" or act == "sneak"
	local wingSpeed, wingWide = 3.2, 9
	if going then
		local reach = if act == "run" then 1.5 elseif act == "sneak" then 0.55 else 1
		-- The body rides on the leg that stands and is lowest when both feet do.
		local wide, duty = M.gait(act, fast)
		local hip, fly = 0, 0
		for _, b in bones do
			hip = if b.role == "leg" then max(hip, b.at[2]) else hip
		end
		local a, up = tread(step, duty)
		local b, over = tread(step + PI, duty)
		if up > 0 and over > 0 then
			fly = min(up, over)
		end
		local on = if up > 0 and over > 0 then 1 elseif up > 0 then abs(b) elseif over > 0 then abs(a) else max(abs(a), abs(b))
		root[2] = fly * 0.35 - max(0.2, hip) * (1 - cos(math.rad(wide * on))) * 0.75 - (if act == "sneak" then 0.25 else 0)
		root[5] = sin(step) * 4 * reach
		root[6] = cos(step) * 3 * reach
		lean = if act == "run" then -14 elseif act == "sneak" then -18 else -4
		nod = -lean * 0.7 + sin(step * 2) * 3
		press = cos(step * 2) * 0.03 * reach
	elseif act == "hop" then
		local h = (step / PI) % 1
		root[2] = arch(h) * (0.7 + fast)
		press = exp(-h * 9) * 0.16 - arch(h) * 0.1
		lean = -8 * cos(h * PI)
	elseif act == "fly" then
		wingSpeed, wingWide = 9 + fast * 4, 34
		root[2] = 0.35 * sin(t * wingSpeed + 2.6) + 0.25 * sin(t * 1.7)
		lean = -10 * fast
		nod = 8 * fast
	elseif act == "swim" then
		root[2] = 0.3 * sin(t * 2)
		root[5] = sin(step * 0.9 + t * 2.4) * 6
		tail = 1
	elseif act == "sleep" then
		press = 0.12 + 0.035 * sin(t * 1.5)
		lean, nod, wingWide = -4, -24, 1
	elseif act == "sit" then
		root[2] = -0.3
		press = 0.05 + 0.015 * sin(t * 2.2)
		nod = 4 * sin(t * 0.9)
	elseif act == "dance" then
		local b = t * 7.4
		root[2] = abs(sin(b)) * 0.45
		root[5] = sin(b / 4) * 35
		root[6] = sin(b / 2) * 11
		press = cos(b * 2) * 0.09
		arms, spread = 40 * sin(b), 55 + 25 * sin(b / 2)
		nod = 12 * sin(b)
		wingWide, wingSpeed = 38, 7.4
	elseif act == "open" then
		press = -0.12 * exp(-m.since * 5) * cos(m.since * 22)
	elseif act == "guard" then
		lean, nod = -10, 6
		arms = 46 + 3 * sin(t * 5)
		press = 0.05 + 0.02 * sin(t * 5)
	elseif act == "attack" then
		local s = strike(k, 0.34)
		lean = -s * 24
		root[3] = -max(0, s) * 1.1 + max(0, -s) * 0.45
		arms = 30 - s * 78
		jaw, press = max(0, s) * 34, -s * 0.09
		flap = -s * 42
	elseif act == "slam" then
		local s = strike(k, 0.45)
		root[2] = arch(clamp(k / 0.52, 0, 1)) * 2.1
		lean = -s * 34
		arms = 60 - s * 115
		press = if k > 0.52 then exp(-(k - 0.52) * 9) * 0.26 * cos((k - 0.52) * 30) else -0.08
		flap = -s * 60
	elseif act == "cast" then
		local s = strike(k, 0.55)
		arms = 95 - s * 25
		spread = 34 * smooth(0, 0.5, k) * (1 - smooth(0.7, 1, k))
		root[2] = 0.6 * arch(k)
		lean, nod = 12 * max(0, -s) - 14 * max(0, s), 8 * max(0, -s)
		root[4] = 0
	elseif act == "hurt" then
		local s = exp(-k * 3.4) * (1 - k)
		lean = 30 * s
		root[3] = 0.9 * s * sin(k * PI)
		root[6] = sin(k * 26) * 9 * s
		arms, spread = 45 * s, 55 * s
		press = -0.16 * s * cos(k * 14)
		jaw = 26 * s
	elseif act == "cheer" then
		local h = (k * 2) % 1
		local out = 1 - smooth(0.86, 1, k)
		root[2] = arch(h) * 1.5 * out
		press = (exp(-h * 8) * 0.2 - arch(h) * 0.13) * out
		arms, spread = 165 * smooth(0, 0.12, k) * out, (24 + 16 * sin(t * 24)) * out
		nod, jaw = 14 * out, 24 * out
		wingWide, wingSpeed = 40, 17
	elseif act == "roar" then
		local s = smooth(0, 0.22, k) * (1 - smooth(0.8, 1, k))
		local back = smooth(0, 0.18, k) * (1 - smooth(0.18, 0.3, k))
		lean = 18 * back - 12 * (s - back)
		nod = 24 * s + sin(t * 46) * 2.5 * s
		jaw = 42 * s
		arms, spread = 26 * s, 62 * s
		press = -0.12 * s + 0.12 * back
		root[1] = sin(t * 61) * 0.07 * s
		flap = 62 * s
	elseif act == "jump" then
		press = if k < 0.2 then 0.24 * arch(k / 0.2) elseif k > 0.82 then 0.2 * arch((k - 0.82) / 0.18) else -0.13
		root[2] = arch((k - 0.18) / 0.66) * 3.2
		arms = 100 * arch((k - 0.12) / 0.7)
		lean = -8
	elseif act == "appear" then
		local s = M.spring(m.since, 13, 6)
		root[7] = max(0.05, s)
		root[5] = 360 * (1 - smooth(0, 0.7, k))
		press = -0.2 * (1 - smooth(0, 0.5, k))
		arms = 150 * arch(k)
	elseif act == "die" then
		root[6] = 92 * smooth(0.12, 0.6, k) * (1 + 0.08 * sin(k * 20) * (1 - k))
		root[2] = 1.1 * arch(k / 0.5)
		root[7] = 1 - 0.98 * smooth(0.72, 1, k)
		spread, jaw = 60 * k, 26
	elseif act == "wave" then
		nod = 6 * sin(k * TAU)
		root[6] = 6 * arch(k)
	elseif act == "eat" then
		local bite = max(0, sin(k * PI * 6))
		lean, nod = -20 * arch(k), -16 * bite * arch(k)
		jaw = 26 * bite
		press = 0.05 * bite
	elseif act == "shake" then
		root[6] = sin(m.since * 44) * 13 * (1 - k)
		press = sin(m.since * 31) * 0.05 * (1 - k)
	elseif act == "spin" then
		root[5] = 720 * smooth(0, 1, k)
		root[2] = arch(k)
		spread = 80 * arch(k)
	elseif act == "look" then
		nod = 5 * sin(k * TAU)
	else
		-- Idle: it breathes, shifts its weight and now and then looks around.
		root[6] = sin(t * 0.9) * 1.6
		press = sin(t * 2.3) * 0.022
		nod = sin(t * 1.15) * 3
		arms = sin(t * 2.3) * 4
	end
	local out: Pose = { root = root, wide = 1 + press * 0.7, tall = 1 - press, bones = {} }
	root[4] += lean
	local glance = if act == "look"
		then sin(k * TAU) * 42
		elseif going or act == "attack" or act == "roar" then 0
		else 20 * smooth(0.55, 0.95, sin(t * 0.55)) * (if sin(t * 0.21) > 0 then 1 else -1)
	-- What hangs on something follows a moment later.
	local late = sin((if going then step * 2 else t * 2.3) - 1.1)
	for _, b in bones do
		local f: Turn = { 0, 0, 0, 0, 0, 0, 1 }
		local side = b.side
		if b.role == "head" then
			f[4], f[5] = nod, glance
			f[6] = if act == "wave" or act == "idle" then sin(t * 0.8) * 5 else 0
		elseif b.role == "jaw" then
			f[4] = -jaw
		elseif b.role == "leg" then
			if going then
				-- Diagonal pairs, so four legs trot and two legs walk.
				local wide, duty = M.gait(act, fast)
				local go, lift = tread(step + (if (side > 0) ~= b.back then 0 else PI), duty)
				f[4] = go * wide
				f[2] = lift * (if act == "run" then 0.4 else 0.22)
			elseif act == "jump" or act == "slam" or act == "cheer" or act == "hop" then
				f[4] = 30 * clamp(root[2], 0, 1)
			elseif act == "sit" then
				f[4] = 78
			elseif act == "fly" or act == "swim" then
				f[4] = -28 + 6 * sin(t * 5 + side)
			elseif act == "dance" then
				f[4] = 26 * sin(t * 7.4 + side * PI / 2)
			elseif act == "attack" or act == "guard" then
				f[4] = side * 16
			end
		elseif b.role == "shin" then
			-- A knee only bends backwards, most while the foot swings to the front.
			if going then
				local _, duty = M.gait(act, fast)
				local _, lift = tread(step + (if side > 0 then 0 else PI), duty)
				f[4] = -lift * (if act == "run" then 82 else 46) - (if act == "run" then 12 else 4)
			elseif act == "jump" or act == "slam" or act == "cheer" or act == "hop" then
				f[4] = -48 * clamp(root[2], 0, 1)
			elseif act == "sit" then
				f[4] = -80
			elseif act == "dance" then
				f[4] = -30 * max(0, sin(t * 7.4 + side * PI / 2))
			end
		elseif b.role == "arm" then
			local go = 0
			if going then
				local wide, duty = M.gait(act, fast)
				go = -(tread(step + (if side > 0 then 0 else PI), duty)) * (if act == "run" then wide * 1.2 else wide * 0.8)
			end
			-- Arms that were sculpted in a pose hold or lean on something.
			local calm = b.posed and not going and spread == 0
			f[4] = (if calm then arms * 0.3 else arms) + go
			f[6] = if calm then 0 else side * (4 + spread)
			if act == "wave" and side > 0 then
				f[4], f[6] = 0, 150 * smooth(0, 0.15, k) * (1 - smooth(0.85, 1, k)) + 22 * sin(t * 13)
			elseif act == "attack" and side < 0 then
				-- One side leads, the other one balances.
				f[4] = arms * 0.35
			end
		elseif b.role == "wing" or b.role == "tip" then
			local lag = if b.role == "tip" then -0.9 else 0
			local beat = sin(t * wingSpeed + lag)
			-- Down fast, up slowly, that gives a wing weight.
			beat = sin(t * wingSpeed + lag + 0.45 * beat)
			f[6] = side * (beat * wingWide * (if b.role == "tip" then 1.15 else 1) + flap)
			if act == "sleep" then
				f[5] = side * 40
			end
		elseif b.role == "fin" then
			f[6] = side * (sin(t * (2.6 + 3 * fast)) * 20 + flap * 0.6)
			f[4] = cos(t * (2.6 + 3 * fast)) * 10
		elseif b.role == "tail" or b.role == "fluke" then
			local lag = if b.role == "fluke" then -1.1 else 0
			local quick = if tail > 0 then 4.4 + 4 * fast elseif act == "cheer" or act == "dance" then 15 else 3.4
			f[5] = sin(t * quick + lag) * (if tail > 0 then 24 elseif going then 14 else 16)
			f[4] = if b.role == "fluke" then sin(t * 3.4 - 1.6) * 16 else nod * 0.3
		elseif b.role == "top" then
			f[4] = late * 6 + lean * 0.35 - nod * 0.2
			f[6] = side * late * 5
		elseif b.role == "loose" then
			f[5] = sin(t * 7) * 14
			f[4] = late * 6
		elseif b.role == "lid" then
			if act == "open" then
				-- Flies up, swings back and stays open.
				f[4] = 112 * M.spring(m.since, 9, 4.5)
			end
		elseif b.role == "door" then
			if act == "open" then
				f[5] = side * 104 * smooth(0, 0.7, m.since)
			end
		elseif b.role == "shell" then
			if act == "open" then
				-- The pieces are thrown apart, fall and vanish.
				local s = m.since
				local wide = max(0.1, math.sqrt(b.at[1] ^ 2 + b.at[3] ^ 2))
				local fly = 9 * (1 - exp(-s * 2.2)) / 2.2 * 1.6
				f[1], f[3] = b.at[1] / wide * fly, b.at[3] / wide * fly
				f[2] = max(-b.at[2], 13 * s - 19 * s * s)
				f[4], f[6] = s * 300 * (if b.at[3] > 0 then 1 else -1), s * 220 * (if b.at[1] > 0 then -1 else 1)
				f[7] = 1 - smooth(0.7, 1.1, s)
			end
		elseif b.role == "spin" then
			f[6] = (t * (if b.name:sub(1, 4) == "Halo" then 26 else 620 + 500 * fast)) % 360
		elseif b.role == "wheel" then
			f[4] = M.roll(m.gone or 0, b.at[2])
		elseif b.role == "part" and b.parent > 0 then
			f[6] = late * 3
		end
		out.bones[b.name] = f
	end
	-- A figure may have habits of its own.
	habits(out, moves, t)
	return out
end
-- From one act to the next without a jerk. `share` is how much of the new one counts.
function M.mix(old: Pose?, new: Pose, share: number): Pose
	if not old or share >= 1 then
		return new
	end
	local function turn(a: Turn?, b: Turn): Turn
		if not a then
			return b
		end
		local out = table.create(7, 0)
		for i = 1, 7 do
			local d = b[i] - a[i]
			if i >= 4 and i <= 6 then
				-- The short way round.
				d = (d + 180) % 360 - 180
			end
			out[i] = a[i] + d * share
		end
		return out
	end
	local out: Pose = {
		root = turn(old.root, new.root),
		wide = old.wide + (new.wide - old.wide) * share,
		tall = old.tall + (new.tall - old.tall) * share,
		bones = {},
	}
	for name, f in new.bones do
		out.bones[name] = turn(old.bones[name], f)
	end
	return out
end
-- What a moving figure does when nobody says anything.
function M.guess(way: string, speed: number, tall: number): (string, number)
	local quick = speed / max(1, tall)
	if way == "walk" then
		return if quick < 0.12 then "idle" elseif quick > 3.4 then "run" else "walk", clamp(quick / 4, 0, 1)
	elseif way == "hop" then
		return if quick < 0.12 then "idle" else "hop", clamp(quick / 4, 0, 1)
	end
	return if way == "rest" then "idle" else way, clamp(quick / 4, 0, 1)
end
-- The pose somebody of a scene has at one moment, only from what the scene says.
function M.posed(figure: Figure, way: string, tall: number, a: any, t: number): Pose
	local long = M.once[a.act]
	local act: string, passed: number = a.act, a.since
	if long and passed >= long and act ~= "die" then
		act, passed = "idle", passed - long
	end
	local step, fast = 0, 0
	if a.going > 0 and (act == "idle" or act == "walk" or act == "run") then
		act, fast = M.guess(way, a.going, tall)
		step = t * a.going * M.rate(figure.bones, act, fast, tall)
	elseif figure.stiff and act == "idle" then
		local pose = M.stiff(figure.bones)
		habits(pose, figure.moves, t)
		return pose
	end
	local pose = M.pose(figure.bones, figure.moves, { act = act, t = t, since = passed, step = step, fast = fast })
	pose.wide *= 1 + a.press * 0.7
	pose.tall *= 1 - a.press
	return pose
end
return M
