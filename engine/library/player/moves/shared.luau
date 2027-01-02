--!strict
local M = {}
--- Air left after seconds without moving: it comes back at regain a second.
function M.air(have: number, since: number, most: number, regain: number): number
	return math.min(most, have + math.max(0, since) * regain)
end
--- Speed of the next moment of a dash: full first, then it runs out.
function M.dash(power: number, share: number): number
	return power * (1 - math.clamp(share, 0, 1) ^ 2 * 0.6)
end
--- Off a wall: away from it and up.
function M.wall(normal: Vector3, power: number): Vector3
	local flat = Vector3.new(normal.X, 0, normal.Z)
	flat = if flat.Magnitude > 0.01 then flat.Unit else Vector3.zero
	return flat * power * 0.7 + Vector3.new(0, power, 0)
end
--- Falling with something open overhead: never faster than sink.
function M.glide(v: Vector3, way: Vector3, sink: number, speed: number): Vector3
	local flat = Vector3.new(way.X, 0, way.Z) * speed
	return Vector3.new(flat.X, math.max(v.Y, -sink), flat.Z)
end
--- Speed on the line to a point, slower near the end so nobody hits the wall.
function M.reel(from: Vector3, to: Vector3, power: number): Vector3
	local way = to - from
	if way.Magnitude < 4 then
		return Vector3.zero
	end
	return way.Unit * math.min(power, way.Magnitude * 6)
end
return M
