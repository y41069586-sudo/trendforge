--!strict
local M = {}
--- Walking with a load: the heavier, the slower, more hands help.
function M.pace(weight: number, hands: number): number
	return math.clamp(1 - weight * 0.1 / math.max(1, hands), 0.2, 1)
end
--- Throwing: heavy things fly less far.
function M.throw(way: Vector3, power: number, weight: number): Vector3
	local flat = Vector3.new(way.X, 0, way.Z)
	flat = if flat.Magnitude > 0.01 then flat.Unit else Vector3.zAxis
	local v = power / math.max(1, weight ^ 0.5)
	return flat * v + Vector3.new(0, v * 0.55, 0)
end
--- Does a goal take this thing?
function M.takes(goal: any, key: string): boolean
	return goal.takes == "" or string.find("," .. goal.takes .. ",", "," .. key .. ",", 1, true) ~= nil
end
return M
