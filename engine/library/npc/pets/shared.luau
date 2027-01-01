--!strict
local M = {}
--- How much of its bonus a pet gives: every level a part more, every tier times over.
function M.strength(cfg: any, level: number, tier: number): number
	return (1 + cfg.per * (level - 1)) * cfg.tierFactor ^ (tier - 1)
end
--- The factors of all pets that are along, one after the other.
function M.total(cfg: any, list: { any }): { [string]: number }
	local all: { [string]: number } = {}
	for _, one in list do
		local s = M.strength(cfg, one.level, one.tier)
		for key, v in one.stats do
			local worth = if v >= 1 then 1 + (v - 1) * s else 1 / (1 + (1 / math.max(v, 0.01) - 1) * s)
			if v ~= 1 then
				all[key] = (all[key] or 1) * worth
			end
		end
	end
	return all
end
--- Experience from one level to the next.
function M.need(cfg: any, level: number): number
	return math.floor(cfg.first * cfg.growth ^ (level - 1))
end
--- Adds experience. Returns level and rest.
function M.grow(cfg: any, level: number, have: number, more: number): (number, number)
	have += more
	while level < cfg.levels and have >= M.need(cfg, level) do
		have -= M.need(cfg, level)
		level += 1
	end
	return level, if level >= cfg.levels then 0 else have
end
--- What one can get and how likely, with the luck of a player on everything that is rarer than the usual.
function M.odds(list: { any }, luck: number): { { pet: string, weight: number, share: number } }
	local usual, sum = 0, 0
	for _, one in list do
		usual = math.max(usual, one.weight)
	end
	local out = {}
	for _, one in list do
		local weight = if one.weight < usual then one.weight * luck else one.weight
		sum += weight
		table.insert(out, { pet = one.pet, weight = weight, share = 0 })
	end
	for _, one in out do
		one.share = one.weight / math.max(sum, 1e-9)
	end
	return out
end
function M.percent(share: number): string
	local n = share * 100
	return if n >= 10 then string.format("%d %%", math.round(n)) elseif n >= 1 then string.format("%.1f %%", n) else string.format("%.3f %%", n)
end
--- Where the i-th of n walks, seen from its owner: rows of three behind the back.
function M.place(i: number, n: number, gap: number): Vector3
	local row = math.floor((i - 1) / 3)
	local wide = math.min(3, n - row * 3)
	return Vector3.new(((i - 1) % 3 - (wide - 1) / 2) * gap, 0, gap * (row + 1))
end
--- Pets of one kind and tier that can become one of the next tier, or nothing.
function M.same(list: { [string]: any }, id: string, count: number): { string }?
	local one = list[id]
	local out = { id }
	local others = {}
	for other, its in list do
		if other ~= id and one and its.kind == one.kind and its.tier == one.tier then
			table.insert(others, { id = other, level = its.level })
		end
	end
	-- The weakest go first.
	table.sort(others, function(a: any, b: any): boolean
		return if a.level == b.level then a.id < b.id else a.level < b.level
	end)
	for i = 1, math.min(count - 1, #others) do
		table.insert(out, others[i].id)
	end
	return if one and #out >= count then out else nil
end
return M
