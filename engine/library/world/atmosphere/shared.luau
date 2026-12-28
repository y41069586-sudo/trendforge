--!strict
local M = {}
function M.fog(density: number, haze: number, amount: number): (number, number)
	return math.clamp(density * amount * 2, 0, 1), math.clamp(haze * amount * 2, 0, 10)
end
-- As bright as `base`, in the tone of another colour.
type Tone = { R: number, G: number, B: number }
function M.tone(base: Tone, air: Tone, amount: number): (number, number, number)
	local most = math.max(air.R, air.G, air.B, 0.001)
	local k = math.max(base.R, base.G, base.B) * amount / most
	return math.min(1, air.R * k), math.min(1, air.G * k), math.min(1, air.B * k)
end
return M
