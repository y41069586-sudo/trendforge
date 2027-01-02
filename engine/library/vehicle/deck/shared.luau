--!strict
-- How a plane flies that people walk around in. Pure numbers: studs, seconds and
-- degrees. `x` is the way along the route, `side` how far right of it, `y` the
-- height of the wheels above the ground.
local M = {}

-- `grip` is the share of what the wheel does that is lost, `dark` the share of the
-- lamps on board that are out.
export type Effect = { lift: number?, drag: number?, roll: number?, pitch: number?, leak: number?, grip: number?, dark: number? }
export type Strip = { name: string, kind: string, at: number, length: number, width: number, stop: boolean?, visit: boolean?, done: boolean?, say: string?, area: string?, hand: number?, berth: number? }
export type Engine = { on: boolean, broken: boolean, rpm: number }
export type State = {
	x: number, y: number, side: number, vx: number, vy: number,
	pitch: number, roll: number, heading: number,
	throttle: number, flaps: number, gear: number,
	flapsWanted: number, gearWanted: number, brake: boolean,
	engines: { Engine }, fuel: number,
	ground: boolean, flown: boolean, phase: string, stall: boolean,
	hardest: number, touch: Touch?, slip: number, top: number, stuck: boolean?,
	-- How fast it rolls and how fast the nose moves, in degrees per second.
	turn: number, nod: number, gain: number,
	spoilers: number, spoilersWanted: number, reverse: boolean, auto: Auto,
}
-- What the autopilot was told: `route` follows the way, without it the heading counts.
export type Auto = { on: boolean, thrust: boolean, route: boolean, heading: number, height: number, speed: number }
export type Touch = { sink: number, jolt: number, grade: string, kind: string, name: string, off: number, bounces: number }
export type Input = { x: number, y: number, pilot: boolean, assist: number }
export type Config = {
	stall: number, cruise: number, power: number, ceiling: number, burn: number, strength: number, gravity: number,
	span: number?,
}
-- What the ground does to wheels, to a belly, and how hard it is to hit.
M.surfaces = {
	runway = { roll = 0.5, belly = 13, hit = 1, rough = 0 },
	road = { roll = 0.8, belly = 14, hit = 1.05, rough = 0 },
	field = { roll = 5, belly = 9, hit = 1.15, rough = 0.15 },
	reef = { roll = 5, belly = 9, hit = 1.15, rough = 0.15 },
	river = { roll = 26, belly = 10, hit = 1, rough = 0 },
	wild = { roll = 9, belly = 12, hit = 1.45, rough = 1 },
} :: { [string]: { roll: number, belly: number, hit: number, rough: number } }

function M.new(engines: number): State
	local list: { Engine } = {}
	for i = 1, engines do
		list[i] = { on = false, broken = false, rpm = 0 }
	end
	return {
		x = 0, y = 0, side = 0, vx = 0, vy = 0, pitch = 0, roll = 0, heading = 0,
		throttle = 0, flaps = 0, gear = 1, flapsWanted = 0, gearWanted = 1, brake = true,
		engines = list, fuel = 100, ground = true, flown = false, phase = "parked", stall = false,
		hardest = 0, touch = nil, slip = 0, top = 0,
		turn = 0, nod = 0, gain = 0, spoilers = 0, spoilersWanted = 0, reverse = false,
		auto = { on = false, thrust = false, route = true, heading = 0, height = 0, speed = 0 },
	}
end
-- The strip under the plane, or nil over open land.
function M.over(strips: { Strip }, x: number, side: number): Strip?
	for _, s in strips do
		if x >= s.at and x <= s.at + s.length and math.abs(side) <= s.width / 2 then
			return s
		end
	end
	return nil
end
-- The next strip somebody could still reach.
function M.ahead(strips: { Strip }, x: number): Strip?
	local best: Strip? = nil
	for _, s in strips do
		if s.at + s.length * 0.5 > x and (not best or s.at < best.at) then
			best = s
		end
	end
	return best
end
-- Everything that is wrong or pulls, added up.
function M.sum(list: { [any]: Effect }): Effect
	local out = { lift = 0, drag = 0, roll = 0, pitch = 0, leak = 0, grip = 0, dark = 0 }
	for _, e in list do
		out.lift += e.lift or 0
		out.drag += e.drag or 0
		out.roll += e.roll or 0
		out.pitch += e.pitch or 0
		out.leak += e.leak or 0
		out.grip += e.grip or 0
		out.dark += e.dark or 0
	end
	out.lift, out.grip, out.dark = math.clamp(out.lift, 0, 0.75), math.clamp(out.grip, 0, 0.8), math.clamp(out.dark, 0, 1)
	return out :: Effect
end
-- Weight away from the middle pulls that side down. `spots` are places on board,
-- `half` the distance from the middle to the wing tip.
function M.balance(spots: { { number } }, half: number, each: number): Effect
	local roll = 0
	for _, p in spots do
		-- People inside hardly matter, somebody out on the wing does.
		local out = math.clamp(p[1] / half, -1, 1)
		roll += out * math.abs(out) * each
	end
	return { roll = roll }
end
-- What easy (1), medium (2) and hard (3) do to everything that shakes and breaks.
function M.hard(level: any): number
	return if level == 1 then 0.55 elseif level == 3 then 1.4 else 1
end
-- What bad air does at this point of the way: long rolls with short knocks on top,
-- swelling at both ends of the stretch.
function M.gust(list: { { from: number, to: number, strength: number } }, way: number, time: number, hard: number?): Effect
	for _, g in list do
		if way >= g.from and way <= g.to then
			local swell = math.clamp(math.min(way - g.from, g.to - way) / 3, 0, 1)
			local wave = 0.62 * math.sin(time * 0.75) + 0.28 * math.sin(time * 1.9 + 1) + 0.1 * math.sin(time * 5.3)
			local k = g.strength * swell * (hard or 1)
			return { roll = wave * k, pitch = math.sin(time * 1.3 + 2) * k * 0.16 }
		end
	end
	return {}
end
-- Air is never quite still. Small and slow, one feels it rather than steers against it.
function M.air(time: number, speed: number): Effect
	local k = math.clamp(speed / 160, 0, 1.2)
	return {
		roll = (math.sin(time * 0.61) + 0.6 * math.sin(time * 1.43 + 2)) * 0.9 * k,
		pitch = (math.sin(time * 0.83 + 1) + 0.5 * math.sin(time * 2.1)) * 0.22 * k,
	}
end
-- Hands of the autopilot: what it does with the stick, and with the throttle if that
-- is its job too. It banks gently and never climbs away from its speed.
function M.steer(s: State, dt: number, c: Config): (number, number)
	local a = s.auto
	if a.thrust then
		s.throttle = math.clamp(s.throttle + ((a.speed - s.vx) * 0.02 - s.gain * 0.09) * dt, 0, 1)
	end
	if not a.on then
		return 0, 0
	end
	local way = if a.route then math.clamp(-s.side * 0.09, -22, 22) else a.heading
	local bank = math.clamp((way - s.heading) * 1.7, -24, 24)
	local climb = math.clamp((a.height - s.y) * 0.16, -11, 11)
	if s.vx < c.stall * 1.18 then
		climb = math.min(climb, (s.vx / c.stall - 1.1) * 60)
	end
	return math.clamp((bank - s.roll) * 0.07 - s.turn * 0.03, -1, 1), math.clamp((climb - s.vy) * 0.11 - s.nod * 0.09, -0.8, 0.8)
end
-- The next place with fuel if the tank wants it. Close above the ground a pilot may
-- use nearly all of it, higher up half of it is too late to begin.
function M.pump(s: State, strips: { Strip }): Strip?
	-- Where somebody waits it comes down anyway, whatever the tank says.
	for _, strip in strips do
		if strip.visit and not strip.done then
			return strip
		end
	end
	if s.fuel >= 60 then
		return nil
	end
	for _, strip in strips do
		if strip.stop and strip.at + strip.length * (if s.y < 60 then 0.8 else 0.5) > s.x then
			return strip
		end
	end
	return nil
end
-- Whether the only person on board may leave the wheel for a while: high enough,
-- level or tipped only for a moment (`steady`), and nothing to land on yet.
function M.calm(s: State, strips: { Strip }, goal: number, steady: boolean?): boolean
	local pump = M.pump(s, strips)
	local near = if pump then math.min(goal, pump.at) else goal
	return s.y > 80 and near - s.x > 3200 and not s.stall and (steady == true or math.abs(s.roll) < 30)
end
-- Turns lift into numbers: what a wing carries at an angle.
function M.lift(alpha: number, flaps: number): (number, boolean)
	local peak = 15 + flaps * 1.5
	if alpha > peak then
		return math.max(0.35, 0.25 + 0.075 * peak + 0.45 * flaps - (alpha - peak) * 0.13), true
	end
	return math.max(-0.5, 0.25 + 0.075 * alpha + 0.45 * flaps), false
end
-- The angle at which the wing carries exactly the plane.
function M.level(speed: number, flaps: number, loss: number, c: Config): number
	local q = math.max(0.2, (speed / c.stall) ^ 2)
	return math.clamp((1 / (q * math.max(0.2, 1 - loss)) - 0.25 - 0.45 * flaps) / 0.075, -4, 14)
end
local function approach(v: number, to: number, most: number): number
	return v + math.clamp(to - v, -most, most)
end
function M.thrust(s: State, c: Config): (number, number)
	-- Total push and how much more the right side pushes than the left.
	local n = #s.engines
	local total, lean = 0, 0
	for i, e in s.engines do
		total += e.rpm / n
		local at = if n == 1 then 0 else (i - 1) / (n - 1) * 2 - 1
		lean += e.rpm * at / n
	end
	local thin = 1 - math.clamp((s.y - c.ceiling) / (c.ceiling * 0.4), 0, 1)
	return total * c.power * math.max(0.2, 1 - 0.35 * s.vx / c.cruise) * thin, lean
end
function M.grade(jolt: number, c: Config): string
	return if jolt < 6 * c.strength
		then "soft"
		elseif jolt < 12 * c.strength then "firm"
		elseif jolt < 24 * c.strength then "hard"
		else "crash"
end
local function land(s: State, strips: { Strip }, c: Config): Touch
	local strip = M.over(strips, s.x, s.side)
	local kind = if strip then strip.kind else "wild"
	local surface = M.surfaces[kind] or M.surfaces.wild
	local sink = math.max(0, -s.vy)
	local jolt = sink * surface.hit
	-- Wheels help everywhere but in water, a belly takes less.
	if kind == "river" then
		jolt *= if s.gear > 0.5 then 1.7 else 0.9
	elseif s.gear < 0.9 then
		jolt = jolt * 1.5 + 2
	end
	if math.abs(s.roll) > 14 then
		jolt *= 1 + (math.abs(s.roll) - 14) / 30
	end
	if s.pitch < -5 then
		jolt *= 1 + (-5 - s.pitch) / 12
	end
	local before = s.touch
	return {
		sink = sink,
		jolt = jolt,
		grade = M.grade(jolt, c),
		kind = kind,
		name = if strip then strip.name else "",
		off = math.abs(s.side),
		bounces = if before then before.bounces + 1 else 0,
	}
end
-- Where it comes to a stand beside a real place. Whoever touches down too far on
-- gets the place further on, nobody rolls past the people who wait.
local STOPS = 11
-- Studs behind the end of a strip on which one can still get up.
local WILD = 900
local function beyond(strips: { Strip }, x: number): boolean
	local last = -math.huge
	for _, strip in strips do
		if strip.at <= x then
			last = math.max(last, strip.at + strip.length)
		end
	end
	return x > last + WILD
end
function M.berth(s: State, strip: Strip)
	if strip.berth then
		strip.berth = math.max(strip.berth, s.x + s.vx * s.vx / (2 * STOPS) + 8)
	end
end
-- One step. Returns "lifted", "hopped", "touched", "stopped"
-- or "crashed" when that happens.
function M.step(s: State, dt: number, input: Input, e: Effect, strips: { Strip }, c: Config): string?
	if s.phase == "crashed" or s.phase == "stopped" then
		return nil
	end
	local event: string? = nil
	s.gear = approach(s.gear, s.gearWanted, dt / 3)
	s.flaps = approach(s.flaps, s.flapsWanted, dt / 2.5)
	if s.ground and s.throttle > 0.6 and not s.reverse then
		-- Whoever pushes the levers forward wants to fly.
		s.spoilersWanted = 0
	end
	s.spoilers = approach(s.spoilers, s.spoilersWanted, dt / 0.7)
	if s.reverse and (not s.ground or s.vx < 16) then
		s.reverse, s.throttle = false, 0
	end
	local burning = 0
	for _, engine in s.engines do
		local runs = engine.on and not engine.broken and s.fuel > 0
		engine.rpm = approach(engine.rpm, if runs then 0.12 + 0.88 * s.throttle else 0, dt * (if runs then 0.12 + 0.44 * engine.rpm else 0.35))
		burning += engine.rpm
	end
	-- A leak only runs while the engines pull on the line, not at a stop.
	s.fuel = math.max(0, s.fuel - (burning / #s.engines * c.burn + (if burning > 0 then e.leak or 0 else 0)) * dt)

	local speed = math.sqrt(s.vx ^ 2 + s.vy ^ 2)
	local q = (speed / c.stall) ^ 2
	local bite = math.clamp(q, 0, 1.25)
	local path = if speed > 5 then math.deg(math.atan2(s.vy, math.max(1, s.vx))) else 0
	local alpha = s.pitch - path
	local loss = e.lift or 0
	local cl, stalled = M.lift(alpha, s.flaps)
	s.stall = stalled and not s.ground
	local push, lean = M.thrust(s, c)
	if s.reverse then
		push *= -0.55
	end
	-- Close above the ground the air cushions the wing: it carries more and floats.
	local cushion = 1 - math.clamp(s.y / ((c.span or 26) * 0.9), 0, 1)
	local up = c.gravity * q * cl * (1 - loss) * (1 - 0.55 * s.spoilers) * (1 + 0.05 * cushion)
	local resist = q * (1.25 * (1 + s.gear * 0.8 + s.flaps * 0.9 + s.spoilers * 0.9 + (e.drag or 0)) + 0.8 * cl ^ 2 * (1 - 0.4 * cushion))

	-- Turning. Without a pilot only the pull of what is broken is left.
	local x = if input.pilot then math.clamp(input.x, -1, 1) else 0
	local y = if input.pilot then math.clamp(input.y, -1, 1) else 0
	local handsOn = math.abs(x) >= 0.1 or math.abs(y) >= 0.1
	if s.auto.on or s.auto.thrust then
		local ax, ay = M.steer(s, dt, c)
		if s.auto.on and not s.ground and not handsOn then
			x, y = ax, ay
		end
	end
	local pull = (e.roll or 0) - lean * 9
	if s.ground then
		s.roll = approach(s.roll, 0, dt * 30)
		s.turn, s.nod = 0, 0
		s.heading += (x * 13 + pull * 0.12) * math.clamp(s.vx / 25, 0, 1) * dt
		s.heading -= s.heading * dt * input.assist * 0.5
		-- The nose only comes up once the wing carries something.
		local want = if q > 0.55 then math.max(0, y) * 13 else 0
		s.pitch = approach(s.pitch, want, dt * (if s.pitch > want then 5 else 7))
	else
		-- Something this heavy does not jump: the stick asks for a speed of turning,
		-- the body follows and swings out.
		local turn = (x * 40 * (1 - (e.grip or 0)) + pull) * bite
		if math.abs(x) < 0.1 then
			turn -= s.roll * (0.12 + 0.75 * input.assist)
		end
		if s.stall then
			turn += (if s.roll >= 0 then 1 else -1) * 9
		end
		s.turn += (turn - s.turn) * math.min(1, dt * 3)
		s.roll = math.clamp(s.roll + s.turn * dt, -48, 48)
		if math.abs(s.roll) >= 48 then
			s.turn = 0
		end
		s.heading += math.deg(c.gravity * math.tan(math.rad(s.roll)) / math.max(speed, 30)) * dt
		if not s.auto.on then
			s.heading -= s.heading * dt * input.assist * 0.25
		end
		local nod = (y * 14 + (e.pitch or 0)) * bite
		if math.abs(y) < 0.1 then
			nod += (M.level(speed, s.flaps, loss, c) - s.pitch) * 0.8 * input.assist
		end
		if s.stall then
			nod -= 16
		end
		s.nod += (nod - s.nod) * math.min(1, dt * 3.4)
		s.pitch = math.clamp(s.pitch + s.nod * dt, -28, 24)
	end
	s.heading = math.clamp(s.heading, -40, 40)

	-- Along the way of flight and across it.
	local rise = math.rad(path)
	local ax = (push * math.cos(math.rad(s.pitch)) - resist * math.cos(rise)) - up * math.sin(rise)
	s.gain = ax
	local ay = up * math.cos(rise) * math.cos(math.rad(s.roll)) + push * math.sin(math.rad(s.pitch)) - resist * math.sin(rise) - c.gravity
	if s.ground then
		local strip = M.over(strips, s.x, s.side)
		local surface = M.surfaces[if strip then strip.kind else "wild"] or M.surfaces.wild
		local weight = math.clamp(1 - up / c.gravity, 0, 1)
		local hold = if s.gear > 0.5 then surface.roll + (if s.brake then 15 else 0) else surface.belly
		s.slip = surface.rough * math.clamp(s.vx / 60, 0, 1.5)
		if s.vx <= hold * weight * dt and push <= hold * weight then
			s.vx = 0
		else
			s.vx = math.max(0, s.vx + (push - resist - hold * weight) * dt)
		end
		local berth = strip and strip.berth
		if s.flown and strip and berth and not strip.done then
			-- It rolls to its place, slows down on the last studs and stands straight.
			local left = berth - s.x
			local most = math.sqrt(math.max(0, 2 * STOPS * (left - 0.5)))
			if left < 1 then
				s.vx = 0
			elseif s.vx > most then
				s.vx = most
			else
				s.vx = math.max(s.vx, math.min(most, 42, s.vx + 30 * dt))
			end
			local near = math.clamp(1 - left / 500, 0, 1)
			s.heading -= s.heading * math.min(1, dt * 1.5 * near)
			s.side -= math.clamp(s.side, -16, 16) * math.min(1, dt * near)
		end
		s.side += s.vx * math.sin(math.rad(s.heading)) * dt
		if ay > 0 and s.pitch > 1 then
			s.ground, s.vy, s.phase = false, 0, "flying"
			if not s.flown then
				event = "lifted"
			end
			s.flown = true
		else
			s.vy, s.y = 0, 0
			if s.phase == "parked" and s.vx > 1 then
				s.phase = "rolling"
			end
			if s.flown and s.vx < 0.6 then
				s.phase = "stopped"
				event = "stopped"
			elseif not s.flown and s.vx > 20 and beyond(strips, s.x) then
				-- Never pulled up: behind the end of the strip nobody rolls on forever.
				local touch = land(s, strips, c)
				touch.grade = "crash"
				s.touch, s.phase, s.vx, event = touch, "crashed", 0, "crashed"
			end
		end
	else
		s.slip = 0
		s.vx = math.max(8, s.vx + ax * dt)
		s.vy = math.clamp(s.vy + ay * dt, -70, 60)
		s.side += s.vx * math.sin(math.rad(s.heading)) * dt
		s.y += s.vy * dt
		s.top = math.max(s.top, s.y)
		if s.y <= 0 then
			local touch = land(s, strips, c)
			local first = strips[1]
			if s.top < 25 and touch.kind == "runway" and s.gear > 0.9 and touch.grade ~= "crash" and first and s.x < first.at + first.length then
				-- A hop while taking off is no landing yet.
				s.ground, s.flown, s.vy, s.y, s.phase = true, false, 0, 0, "rolling"
				s.x += s.vx * dt
				return "hopped"
			end
			s.touch, s.y = touch, 0
			s.hardest = math.max(s.hardest, touch.jolt)
			event = "touched"
			if touch.grade == "crash" then
				s.phase, s.vx, s.vy, event = "crashed", s.vx * 0.2, 0, "crashed"
			elseif touch.sink > 5 and touch.bounces < 3 then
				-- A hard touch throws it up again.
				s.vy = touch.sink * 0.28
				s.y = 0.05
			else
				-- The flaps on top of the wing come up by themselves and press it down.
				s.ground, s.vy, s.phase, s.spoilersWanted = true, 0, "landed", 1
				local strip = M.over(strips, s.x, s.side)
				if strip then
					M.berth(s, strip)
				end
			end
		end
	end
	s.x += s.vx * math.cos(math.rad(s.heading)) * dt
	return event
end
-- Begins on the way instead of on the ground: engines warm, wheels in, the autopilot
-- holds it level until somebody takes over.
function M.aloft(s: State, share: number, distance: number, c: Config)
	local height, speed = math.min(320, c.ceiling * 0.55), math.max(c.cruise * 0.85, c.stall * 1.5)
	s.x, s.y, s.top, s.vx = distance * math.clamp(share, 0, 90) / 100, height, height, speed
	s.ground, s.flown, s.brake, s.phase = false, true, false, "flying"
	s.gear, s.gearWanted, s.throttle = 0, 0, 0.6
	s.pitch = M.level(speed, 0, 0, c)
	for _, e in s.engines do
		e.on, e.rpm = true, 0.12 + 0.88 * s.throttle
	end
	s.auto.on, s.auto.thrust, s.auto.route, s.auto.height, s.auto.speed = true, true, true, height, speed
end
-- Whoever flies past the last strip gets it once more, further on.
function M.again(strips: { Strip }, x: number, far: number): boolean
	local last = strips[#strips]
	for _, strip in strips do
		if strip.visit and not strip.done then
			last = strip
			break
		end
	end
	if last and x > last.at + last.length then
		last.berth = if last.berth then last.berth - last.at + x + far else nil
		last.at = x + far
		return true
	end
	return false
end
-- A lever that is stuck is said, not asked for again and again.
local function wheels(s: State, where: string): (string, string)
	if s.stuck then
		return "The wheels are stuck", "Crank them down by hand, or slide in on the belly"
	end
	return "Wheels down", where:sub(1, 1):upper() .. where:sub(2) .. " is ahead"
end
-- How long until a place comes, short enough for one line on a small phone.
function M.when(name: string, far: number, speed: number): string
	local short = name:gsub("^[Tt]he ", "")
	return `{short:sub(1, 1):upper()}{short:sub(2)} in {math.ceil(far / math.max(60, speed) / 10) * 10} s`
end
-- What the pilot should do now, in a few words.
function M.advice(s: State, strips: { Strip }, c: Config): (string, string)
	local goal = strips[#strips]
	local left = goal.at - s.x
	if s.phase == "parked" or s.phase == "rolling" then
		local running = false
		for _, e in s.engines do
			running = running or e.on
		end
		if not running then
			return "Start the engines", "Press the engine switches"
		elseif s.brake then
			return "Release the brake", "Then push the throttle"
		elseif s.throttle < 0.8 then
			return "Full throttle", "Push the lever all the way"
		elseif s.vx < c.stall * 0.95 then
			-- A number one can read off the dial, no colour one has to look for.
			return "Keep it straight", `Lift the nose at {math.ceil(c.stall * 0.95)}, now {math.floor(s.vx / 5) * 5}`
		end
		return "Lift the nose", "Pull up gently"
	elseif s.stall then
		return "Too slow!", "Nose down, more throttle"
	elseif s.phase == "landed" then
		return "Brake!", "Throttle off, brake and reverse"
	end
	-- A stop on the way comes before the end of it.
	local pump = M.pump(s, strips)
	if pump then
		local far = pump.at - s.x
		if pump.visit and far > 3200 then
			if s.gearWanted > 0 and s.y > 40 then
				return "Wheels up", "They slow you down"
			end
			return "On course", M.when(pump.name, far, s.vx)
		elseif far > 3200 then
			return "Fuel is low", M.when(pump.name, far, s.vx)
		elseif s.y > math.max(0, far + pump.length * 0.4) * 0.3 + 40 then
			return "Down to " .. pump.name, "Less throttle, nose down a little"
		elseif s.gearWanted < 1 and pump.kind ~= "river" then
			return wheels(s, pump.name)
		elseif s.flapsWanted < 0.9 then
			return "Flaps down", "So it flies slowly"
		elseif far < -pump.length * 0.15 and s.y > 5 then
			return "Set it down now", "Throttle off, half of the runway is left"
		end
		return "Land at " .. pump.name, "Softly, then brake"
	end
	if left > 2600 then
		if s.gearWanted > 0 and s.y > 40 then
			return "Wheels up", "They slow you down"
		elseif s.y < 160 then
			return "Climb", "Up through the clouds into clear air"
		end
		return "On course", M.when(goal.name, left, s.vx)
	end
	local best = M.ahead(strips, s.x)
	if best == goal then
		-- Too high for the runway that is left, not only for its beginning.
		if s.y > math.max(0, left + goal.length * 0.4) * 0.3 + 40 then
			return "Too high", "Less throttle, flaps down"
		elseif s.gearWanted < 1 and goal.kind ~= "river" then
			return wheels(s, if goal.kind == "runway" then "The runway" else goal.name)
		elseif s.flapsWanted < 0.9 then
			return "Flaps down", "So it flies slowly"
		elseif s.vy < -13 and s.y < 160 then
			return "Sinking too fast", "Pull up, a little throttle"
		end
	end
	return "Bring it in", "Touch down as softly as you can"
end
-- Stars for a flight: how it came down and what is still attached.
function M.stars(touch: Touch?, whole: number, reached: boolean): number
	if not touch or touch.grade == "crash" then
		return 0
	end
	local n = 1
	n += if reached and touch.grade ~= "hard" then 1 else 0
	n += if whole >= 0.75 and touch.grade == "soft" or whole >= 0.95 and touch.grade == "firm" then 1 else 0
	return n
end
local function limps(s: State): boolean
	for _, e in s.engines do
		if e.broken or not e.on then
			return true
		end
	end
	return false
end
-- Why the autopilot will not take over right now, nil if it will.
function M.refuse(s: State, c: Config): string?
	if s.ground then
		return "The autopilot only works in the air"
	elseif s.stall or s.vx < c.stall * 1.1 then
		return "Too slow for the autopilot"
	elseif s.y < 45 then
		return "Too low for the autopilot"
	elseif math.abs(s.roll) > 32 then
		return "Level the wings first"
	elseif limps(s) then
		return "The autopilot needs every engine"
	end
	return nil
end
-- When it gives the plane back: close above the ground a pilot has to land.
function M.release(s: State): string?
	if s.ground then
		return ""
	elseif s.stall then
		return "Autopilot off: too slow!"
	elseif limps(s) then
		return "Autopilot off: an engine is out!"
	elseif math.abs(s.roll) > 40 then
		return "Autopilot off: too rough!"
	elseif s.y < 45 and s.vy < 0 then
		return "Autopilot off: your landing"
	end
	return nil
end
-- What a knob of the autopilot may be turned to.
function M.told(what: string, value: number, way: number, c: Config): number
	local step = if what == "height" then 20 elseif what == "speed" then 5 else 2
	local least = if what == "height" then 60 elseif what == "speed" then math.ceil(c.stall * 1.2 / 5) * 5 else -38
	local most = if what == "height" then c.ceiling elseif what == "speed" then c.cruise * 1.3 else 38
	return math.clamp(math.round(value / step + way) * step, least, most)
end
-- What the cabin answers when the pilot calls.
function M.cabin(s: State, belts: boolean): string
	if s.ground then
		return "Cabin is ready, Captain"
	elseif s.stall or math.abs(s.roll) > 25 or math.abs(s.vy) > 22 then
		return "Captain, everybody back here is screaming!"
	elseif not belts then
		return "All calm. May we serve the food?"
	end
	return "Everybody is strapped in, Captain"
end
-- And what the ground answers.
function M.ground(s: State, strips: { Strip }): string
	local to = strips[#strips]
	if s.ground then
		return "Runway is clear. Have a good flight"
	end
	local pump = M.pump(s, strips) or to
	local far = math.max(0, pump.at - s.x)
	return `{pump.name} is {string.format("%.1f", far / 1000)} kilometres ahead`
end
return M
