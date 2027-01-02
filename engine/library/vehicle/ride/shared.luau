--!strict
-- How a ride answers. Pure numbers, so it can be tested and looks the same everywhere.
local M = {}
export type State = { yaw: number, v: number, rise: number, lean: number, air: boolean }
--- Angle of a direction, 0 looks to -z and it grows to the left like CFrame.Angles.
function M.angle(way: Vector3): number
	return math.atan2(-way.X, -way.Z)
end
function M.way(yaw: number): Vector3
	return Vector3.new(-math.sin(yaw), 0, -math.cos(yaw))
end
--- A moment of steering: move is where somebody wants to go, length 0 to 1. Turns the
--- way it looks there, tighter when it is slow, and brakes before it turns around.
function M.steer(s: State, move: Vector3, k: { speed: number, pull: number, turn: number, lean: number }, dt: number)
	local want = math.min(1, Vector3.new(move.X, 0, move.Z).Magnitude)
	local off = 0
	if want > 0.05 then
		off = (M.angle(move) - s.yaw + math.pi) % (2 * math.pi) - math.pi
		local quick = math.rad(k.turn) * (1 - 0.45 * math.clamp(math.abs(s.v) / math.max(1, k.speed), 0, 1))
		s.yaw += math.clamp(off, -quick * dt, quick * dt)
	end
	-- Who wants to go back brakes first.
	local goal = if want <= 0.05 then 0 elseif math.abs(off) > 2 then k.speed * 0.15 else k.speed * want * (1 - 0.35 * math.abs(off) / 2)
	local change = if goal > s.v then k.pull else k.pull * (if want <= 0.05 then 0.9 else 1.8)
	s.v += math.clamp(goal - s.v, -change * dt, change * dt)
	local bend = math.clamp(off * 1.6, -1, 1) * math.clamp(s.v / math.max(1, k.speed), 0, 1)
	s.lean += (math.rad(k.lean) * bend - s.lean) * (1 - math.exp(-dt * 7))
end
--- Up and down: gap is how far the rider is above where they belong, nil over nothing.
function M.rise(s: State, gap: number?, jump: number?, dt: number): number
	if jump and gap and gap < 0.8 and not s.air then
		s.rise, s.air = jump, true
	elseif gap and gap <= 1.2 and s.rise <= 1 then
		-- On the ground it follows every bump, soft and without falling through.
		s.rise, s.air = math.clamp(-gap * 11, -45, 45), false
	else
		s.air = true
		s.rise = math.max(-130, s.rise - 110 * dt)
	end
	return s.rise
end
--- Upgrades of several sources together: {speed, pull, turn, boost}.
function M.sum(sources: { [string]: any }): { [string]: number }
	local out: { [string]: number } = { speed = 1, pull = 1, turn = 1, boost = 1 }
	for _, one in sources do
		for name in out do
			out[name] *= one[name] or 1
		end
	end
	return out
end
return M
