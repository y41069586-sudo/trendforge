--!strict
local M = {}
--- Weight of each entry. Luck lifts the rare ones.
function M.weights(entries: { any }, luck: number): ({ number }, number)
	local out, all = {}, 0
	for i, e in entries do
		out[i] = e.weight * (if e.rare then luck else 1)
		all += out[i]
	end
	return out, all
end
--- The share of every entry in percent, as it has to be shown before buying.
function M.odds(entries: { any }, luck: number): { number }
	local weights, all = M.weights(entries, luck)
	local out = {}
	for i, w in weights do
		out[i] = if all > 0 then w / all * 100 else 0
	end
	return out
end
--- One entry. With sure rare ones come at the latest after so many tries without.
function M.roll(entries: { any }, luck: number, roll: number, missed: number, sure: number): (any, number)
	local pool = entries
	if sure > 0 and missed + 1 >= sure then
		pool = {}
		for _, e in entries do
			if e.rare then
				table.insert(pool, e)
			end
		end
		if #pool == 0 then
			pool = entries
		end
	end
	local weights, all = M.weights(pool, luck)
	local at = math.min(roll, 0.999999) * all
	for i, e in pool do
		if at < weights[i] then
			return e, if e.rare then 0 else missed + 1
		end
		at -= weights[i]
	end
	return pool[#pool], missed + 1
end
function M.percent(n: number): string
	return if n >= 10 then string.format("%.0f%%", n) elseif n >= 1 then string.format("%.1f%%", n) else string.format("%.2f%%", n)
end
return M
