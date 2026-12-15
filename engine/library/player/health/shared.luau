--!strict
local M = {}
function M.hit(hp: number, damage: number): (number, boolean)
	assert(damage >= 0 and damage < math.huge, "bad damage")
	return math.max(1, hp - damage), damage >= hp
end
function M.canHelp(helper: any, target: any, states: any): boolean
	return helper ~= target and states[helper] == "alive" and states[target] == "down"
end
return M
