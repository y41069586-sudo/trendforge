--!strict
-- How a car drives. Pure numbers, so the server and the device of the driver
-- come to the same place. yaw 0 looks to -z, it grows to the right.
local M = {}
export type State = { x: number, z: number, y: number, yaw: number, v: number, steer: number }
export type Config = { top: number, pull: number, long: number, wide: number }
function M.new(x: number, y: number, z: number, yaw: number): State
	return { x = x, y = y, z = z, yaw = yaw, v = 0, steer = 0 }
end
function M.way(yaw: number): (number, number)
	return math.sin(yaw), -math.cos(yaw)
end
local function to(v: number, goal: number, most: number): number
	return v + math.clamp(goal - v, -most, most)
end
-- One step. `free(dx, dz, far)` says how many studs are free from the bumper in
-- that direction, or nil for all of them. Returns how hard it hit something.
function M.step(s: State, dt: number, x: number, y: number, c: Config, free: (number, number, number) -> number?): number
	x = math.clamp(x, -1, 1)
	y = math.clamp(y, -1, 1)
	-- The faster it goes, the less the wheels turn.
	local most = math.rad(34) / (1 + math.abs(s.v) / 26)
	s.steer = to(s.steer, x * most, dt * (if math.abs(x) > 0.05 then 1.5 else 2.6))
	if y > 0.05 then
		s.v = if s.v < -0.5 then to(s.v, 0, dt * 55) else to(s.v, c.top * y, dt * c.pull * (1 - 0.55 * math.max(0, s.v) / c.top))
	elseif y < -0.05 then
		s.v = if s.v > 0.5 then to(s.v, 0, dt * 58 * -y) else to(s.v, -14, dt * 14)
	else
		s.v = to(s.v, 0, dt * 7)
	end
	local base = c.long * 0.6
	s.yaw += s.v / base * math.tan(s.steer) * dt
	local dx, dz = M.way(s.yaw)
	local sign = if s.v >= 0 then 1 else -1
	local far = math.abs(s.v) * dt
	local hit = 0
	if far > 0 then
		local room = free(dx * sign, dz * sign, far + 1.2)
		if room and room < far + 0.8 then
			hit = math.abs(s.v)
			far = math.max(0, room - 0.8)
			-- It bounces back a little instead of sticking to the wall.
			s.v = -sign * math.min(5, hit * 0.18)
		end
	end
	s.x += dx * sign * far
	s.z += dz * sign * far
	return hit
end
export type Path = { at: { { number } }, long: { number }, all: number }
function M.path(points: { { number } }): Path
	local long, all = { 0 }, 0
	for i = 2, #points do
		all += math.sqrt((points[i][1] - points[i - 1][1]) ^ 2 + (points[i][3] - points[i - 1][3]) ^ 2)
		long[i] = all
	end
	return { at = points, long = long, all = all }
end
-- Where one is along a path and how far beside it.
function M.along(p: Path, x: number, z: number): (number, number)
	local best, least = 0, math.huge
	for i = 2, #p.at do
		local a, b = p.at[i - 1], p.at[i]
		local ax, az = b[1] - a[1], b[3] - a[3]
		local l2 = ax * ax + az * az
		if l2 > 0 then
			local t = math.clamp(((x - a[1]) * ax + (z - a[3]) * az) / l2, 0, 1)
			local d = math.sqrt((a[1] + ax * t - x) ^ 2 + (a[3] + az * t - z) ^ 2)
			if d < least - 0.01 then
				best, least = p.long[i - 1] + math.sqrt(l2) * t, d
			end
		end
	end
	return best, least
end
-- The place `far` studs along it, and which way it goes there.
function M.on(p: Path, far: number): (number, number, number)
	far = math.clamp(far, 0, p.all)
	for i = 2, #p.at do
		if far <= p.long[i] or i == #p.at then
			local a, b = p.at[i - 1], p.at[i]
			local own = math.max(1e-6, p.long[i] - p.long[i - 1])
			local t = math.clamp((far - p.long[i - 1]) / own, 0, 1)
			return a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t, math.atan2(b[1] - a[1], -(b[3] - a[3]))
		end
	end
	return 0, 0, 0
end
-- What a careful driver does to follow it: steering and pedal.
function M.follow(p: Path, s: State, c: Config): (number, number)
	local far = M.along(p, s.x, s.z)
	local x, z = M.on(p, far + 10 + math.abs(s.v) * 0.45)
	local want = math.atan2(x - s.x, -(z - s.z))
	local gap = (want - s.yaw + math.pi) % (2 * math.pi) - math.pi
	-- Slower before a corner and at the end.
	local _, _, now = M.on(p, far)
	local _, _, soon = M.on(p, far + 12 + math.max(0, s.v) * 1.1)
	local bend = math.abs((soon - now + math.pi) % (2 * math.pi) - math.pi)
	local quick = if bend > 0.3 or math.abs(gap) > 0.35 then 17 else c.top * 0.72
	-- It comes to a stand at the end instead of rolling on.
	quick = math.min(quick, math.max(0, p.all - far - 3) * 0.6)
	return math.clamp(gap * 2.6, -1, 1), math.clamp((quick - s.v) * 0.25, -1, 1)
end
-- How far a needle of the dials stands, 0 to 1. Revs climb within a gear and
-- fall back when the next one is in.
function M.shown(what: string, speed: number, top: number, now: number): number
	local share = math.clamp(math.abs(speed) / math.max(1, top), 0, 1)
	if what == "revs" then
		local gears = 4
		local climb = if share >= 1 then 1 else share * gears % 1
		return math.clamp(0.14 + climb * 0.6 + (if share < 0.01 then math.sin(now * 9) * 0.008 else 0), 0, 1)
	elseif what == "fuel" then
		return 0.7
	end
	return share
end
--- The settings as the driver tuned them: TuneSpeed and TunePull of the player, set by vehicle/tuning.
function M.tuned(c: Config, speed: number?, pull: number?): Config
	if not speed and not pull then
		return c
	end
	local own = table.clone(c)
	own.top, own.pull = c.top * (speed or 1), c.pull * (pull or 1)
	return own
end
return M
