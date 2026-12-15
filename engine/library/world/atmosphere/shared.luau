--!strict
local M = {}
function M.fog(density: number, haze: number, amount: number): (number, number)
	return math.clamp(density * amount * 2, 0, 1), math.clamp(haze * amount * 2, 0, 10)
end
return M
