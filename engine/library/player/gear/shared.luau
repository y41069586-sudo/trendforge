--!strict
-- Values of worn things: what they are, how rare, how well rolled, how far improved.
local M = {}
local names = { "health", "damage", "taken", "speed", "jump", "coins", "luck" }
M.names = names
--- The factors of one piece. roll is 0 to 1, level starts with 1.
function M.stats(kind: any, rarity: any, roll: number, level: number, cfg: any): { [string]: number }
	local out = {}
	local strong = rarity.factor * (1 - cfg.spread + 2 * cfg.spread * roll) * (1 + cfg.step * (level - 1))
	for _, name in names do
		local f = kind.stats[name] or 1
		if f ~= 1 then
			-- Less than nothing would heal whoever is hit.
			out[name] = math.max(0.1, 1 + (f - 1) * strong)
		end
	end
	return out
end
--- One number to compare two pieces.
function M.power(stats: { [string]: number }): number
	local sum = 0
	for _, f in stats do
		sum += math.abs(f - 1) * 100
	end
	return math.floor(sum + 0.5)
end
function M.price(cfg: any, rarity: any, level: number): number
	return math.floor(cfg.cost * rarity.factor * cfg.growth ^ (level - 1))
end
function M.total(list: { { [string]: number } }): { [string]: number }
	local out: { [string]: number } = {}
	for _, stats in list do
		for name, f in stats do
			out[name] = (out[name] or 1) * f
		end
	end
	return out
end
--- "+20% damage, -10% damage taken"
function M.words(stats: { [string]: number }, words: { [string]: string }): string
	local out = {}
	for _, name in names do
		local f = stats[name]
		if f and math.abs(f - 1) > 0.004 then
			table.insert(out, `{if f > 1 then "+" else "-"}{math.floor(math.abs(f - 1) * 100 + 0.5)}% {words[name] or name}`)
		end
	end
	return table.concat(out, ", ")
end
return M
