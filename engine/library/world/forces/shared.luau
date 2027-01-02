--!strict
local M = {}
--- Is a point inside a field: a box that stands at its frame.
function M.inside(field: CFrame, size: Vector3, at: Vector3): boolean
	local p = field:PointToObjectSpace(at)
	return math.abs(p.X) <= size.X / 2 and math.abs(p.Z) <= size.Z / 2 and p.Y >= -1 and p.Y <= size.Y
end
--- Where a field pushes, from its turn in degrees: 0 is ahead (-z).
function M.way(turn: number): Vector3
	local a = math.rad(turn)
	return Vector3.new(-math.sin(a), 0, -math.cos(a))
end
--- Speed of the next moment in a wind: it carries up to power and not faster.
function M.carry(v: Vector3, way: Vector3, power: number, dt: number): Vector3
	local along = v:Dot(way)
	if along >= power then
		return v
	end
	return v + way * math.min(power - along, power * 4 * dt)
end
return M
