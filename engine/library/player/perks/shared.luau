--!strict
local M = {}
export type Perk = { key: string, effect: string, value: number, color: string }
export type Total = {
	coins: number,
	speed: number,
	bag: number,
	luck: number,
	power: number,
	growth: number,
	throws: number,
	auto: number,
	trail: string?,
}
-- Better upgrades of a kind replace weaker ones, passes come on top.
function M.total(upgrades: { Perk }, bought: { [string]: boolean }, passes: { Perk }, owned: (string) -> boolean): Total
	local out: Total = { coins = 1, speed = 1, bag = 0, luck = 1, power = 1, growth = 1, throws = 1, auto = 0, trail = nil }
	for _, p in upgrades do
		if bought[p.key] then
			if p.effect == "trail" then
				out.trail = p.color
			else
				(out :: any)[p.effect] = math.max((out :: any)[p.effect], p.value)
			end
		end
	end
	for _, p in passes do
		if owned(p.key) then
			if p.effect == "trail" then
				out.trail = p.color
			elseif p.effect == "bag" then
				out.bag += p.value
			elseif p.effect == "throws" or p.effect == "auto" then
				(out :: any)[p.effect] = math.max((out :: any)[p.effect], p.value)
			else
				(out :: any)[p.effect] *= p.value
			end
		end
	end
	return out
end
return M
