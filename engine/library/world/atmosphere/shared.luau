--!strict
local M = {}
function M.fog(density: number, haze: number, amount: number): (number, number)
	return math.clamp(density * amount * 2, 0, 1), math.clamp(haze * amount * 2, 0, 10)
end
-- The hour between two hours. From evening to morning it goes through midnight.
function M.hour(from: number, to: number, share: number): number
	local ahead = (to - from) % 24
	if ahead > 18 then
		-- Nearly the same time: a step back, not once around the world.
		ahead -= 24
	end
	return (from + ahead * share) % 24
end
-- As bright as `base`, in the tone of another colour.
type Tone = { R: number, G: number, B: number }
function M.tone(base: Tone, air: Tone, amount: number): (number, number, number)
	local most = math.max(air.R, air.G, air.B, 0.001)
	local k = math.max(base.R, base.G, base.B) * amount / most
	return math.min(1, air.R * k), math.min(1, air.G * k), math.min(1, air.B * k)
end
-- How a lifelike picture differs from a painted one: less paint, more air between
-- near and far, shadows that take their light from the sky. At 0.5 nothing changes.
function M.natural(depth: number): { saturation: number, contrast: number, haze: number, diffuse: number }
	local by = (math.clamp(depth, 0, 1) - 0.5) * 2
	return {
		saturation = -0.12 * by,
		contrast = 0.03 * math.max(by, 0),
		haze = 1 + 0.5 * by,
		diffuse = 0.5 + 0.5 * math.max(by, 0),
	}
end
return M
