--!strict
local M = {}
function M.allowed(
	a: string?,
	b: string?,
	distance: number,
	dot: number,
	clear: boolean,
	nextTime: number,
	now: number,
	range: number
)
	return a ~= nil and b ~= nil and a ~= b and distance <= range and dot >= 0.65 and clear and now >= nextTime
end
return M
