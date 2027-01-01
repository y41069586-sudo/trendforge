--!strict
local M = {}
function M.price(part: any, level: number): number
	return math.floor(part.price * part.growth ^ level + 0.5)
end
--- All factors of what somebody has: {speed, pull, turn, boost, tank, tough}.
function M.factors(parts: { any }, levels: { [string]: number }): { [string]: number }
	local out: { [string]: number } = { speed = 1, pull = 1, turn = 1, boost = 1, tank = 1, tough = 1 }
	for _, part in parts do
		out[part.does] += part.each * math.min(part.levels, levels[part.key] or 0)
	end
	return out
end
--- What is left of the speed: a worn one is slower, an empty one crawls.
function M.left(slow: number, fuel: number, condition: number): number
	return if fuel <= 0 then 0.18 else 1 - slow * (1 - math.clamp(condition, 0, 1)) ^ 2
end
--- A share after a way, when all of it lasts that many studs.
function M.used(have: number, way: number, lasts: number): number
	return if lasts <= 0 then have else math.clamp(have - way / lasts, 0, 1)
end
--- Coins for what is missing.
function M.bill(price: number, have: number): number
	return math.ceil(price * (1 - have) - 1e-6)
end
return M
