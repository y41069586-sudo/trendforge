--!strict
local M = {}
function M.phase(t: number, seconds: number): number
	return 1 - math.abs(t / seconds % 2 - 1)
end
function M.duration(distance: number, seconds: number, speed: number)
	return math.max(0.1, seconds, distance / speed)
end
return M
