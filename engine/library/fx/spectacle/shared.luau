--!strict
-- How strong a moment is and what belongs to it. No Roblox in here.
local M = {}
export type Scene = {
	wait: number,
	hold: number,
	shake: number,
	rings: number,
	chunks: number,
	cracks: number,
	dust: number,
	sparks: number,
	rays: number,
	reach: number,
	paper: number,
	rockets: number,
	flash: number,
	dark: number,
}
M.scenes = {
	{ wait = 0, hold = 0, shake = 0.15, rings = 1, chunks = 0, cracks = 0, dust = 5, sparks = 6, rays = 8, reach = 9, paper = 14, rockets = 0, flash = 0, dark = 1 },
	{ wait = 0.2, hold = 0.2, shake = 0.45, rings = 2, chunks = 8, cracks = 0, dust = 8, sparks = 16, rays = 10, reach = 15, paper = 30, rockets = 0, flash = 0.2, dark = 1.2 },
	{ wait = 0.8, hold = 0.6, shake = 0.9, rings = 3, chunks = 18, cracks = 9, dust = 11, sparks = 30, rays = 12, reach = 26, paper = 56, rockets = 2, flash = 0.45, dark = 1.4 },
	{ wait = 1.6, hold = 1.1, shake = 1.6, rings = 4, chunks = 30, cracks = 14, dust = 14, sparks = 46, rays = 14, reach = 44, paper = 84, rockets = 4, flash = 0.75, dark = 1.7 },
	{ wait = 2.8, hold = 1.8, shake = 2.6, rings = 5, chunks = 44, cracks = 20, dust = 18, sparks = 64, rays = 18, reach = 70, paper = 120, rockets = 7, flash = 1, dark = 2 },
} :: { Scene }
-- The odds decide. A tier lifts the grade, so a legendary is never shown small.
local lifts = { 1, 1, 2, 3, 4, 5, 5 }
function M.grade(odds: number, tier: number?): number
	local by = if odds >= 1e6 then 5 elseif odds >= 5000 then 4 elseif odds >= 200 then 3 elseif odds >= 15 then 2 else 1
	return math.max(by, lifts[math.clamp(tier or 1, 1, #lifts)])
end
function M.scene(grade: number): Scene
	return M.scenes[math.clamp(math.floor(grade), 1, #M.scenes)]
end
-- 1234567 as 1,234,567. Nobody reads digits without breaks.
function M.commas(n: number): string
	if n >= 1e15 then
		return string.format("%.2e", n)
	end
	local text = string.format("%.0f", n)
	local out = text:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	return if out:sub(1, 1) == "," then out:sub(2) else out
end
-- The number runs up fast and brakes at the end, so everybody keeps reading.
function M.counted(odds: number, t: number): number
	local k = 1 - (1 - math.clamp(t, 0, 1)) ^ 3
	return math.max(1, math.floor(odds ^ k + 0.5))
end
-- A thrown thing after t seconds, it stays where it hits the ground.
function M.fall(speed: number, height: number, pull: number, t: number): (number, boolean)
	local y = height + speed * t - pull * t * t / 2
	return math.max(0, y), y <= 0 and t > 0
end
return M
