--!strict
local M = {}
M.tiers = {
	{ name = "Common", weight = 62, color = "c9d3dc" },
	{ name = "Rare", weight = 27, color = "5fc4ff" },
	{ name = "Epic", weight = 9, color = "c58bff" },
	{ name = "Legendary", weight = 2, color = "ffc83d" },
	{ name = "Mythic", weight = 0.4, color = "ff5f7a" },
	{ name = "Cosmic", weight = 0.07, color = "5ff0e0" },
	{ name = "Secret", weight = 0.01, color = "ffffff" },
}
-- Lucky finishes. `one` is the chance as 1 in n.
M.coats = {
	{ name = "Prismatic", one = 400, factor = 10 },
	{ name = "Crystal", one = 60, factor = 4 },
	{ name = "Golden", one = 14, factor = 2 },
	{ name = "Midnight", one = 5000, factor = 25 },
}
export type Find = { kind: number, coat: string?, born: number? }

function M.factor(coat: string?): number
	for _, c in M.coats do
		if c.name == coat then
			return c.factor
		end
	end
	return 1
end
-- `lift` above 1 shifts weight towards rare tiers. `at` and `luck` are 0 to 1.
function M.pick(kinds: { any }, zone: number, lift: number, at: number, luck: number): (Find, number)
	local list, total = {}, 0
	for i, k in kinds do
		if k.zone == zone then
			local w = M.tiers[k.tier].weight * lift ^ (k.tier - 1)
			total += w
			table.insert(list, { i, w })
		end
	end
	assert(#list > 0, "Nothing lives in zone " .. zone)
	local left = at * total
	local chosen = list[#list]
	for _, item in list do
		left -= item[2]
		if left < 0 then
			chosen = item
			break
		end
	end
	local coat, share = nil :: string?, 1
	local from = 0
	for _, c in M.coats do
		from += lift / c.one
		if luck < from then
			coat, share = c.name, lift / c.one
			break
		end
	end
	return { kind = chosen[1], coat = coat }, math.max(1, math.round(total / chosen[2] / share))
end
function M.value(kinds: { any }, find: Find): number
	return kinds[find.kind].income * M.factor(find.coat)
end
-- Size in a pen: rare ones are larger, nobody is wider than two places.
M.widest = 13
function M.tall(tier: number, span: number): number
	return math.min(1 + (tier - 1) * 0.22, M.widest / math.max(1, span))
end
-- How grown a find is, 0 to 1. Rare ones take longer. `seconds` 0 means it is
-- grown from the start.
function M.grown(kinds: { any }, find: Find, seconds: number, now: number): number
	if seconds <= 0 or not find.born then
		return 1
	end
	return math.clamp((now - find.born) / (seconds * kinds[find.kind].tier), 0, 1)
end
M.young = 0.25
-- What it earns at its age. `look` is the share of its final size.
function M.age(grown: number): (number, number)
	return M.young + (1 - M.young) * grown, if grown >= 1 then 1 else 0.45 + 0.15 * math.floor(grown * 3)
end
function M.rate(kinds: { any }, pen: { Find }, found: number, bonus: number, seconds: number?, now: number?): number
	local sum = 0
	for _, f in pen do
		sum += M.value(kinds, f) * (M.age(M.grown(kinds, f, seconds or 0, now or 0)))
	end
	-- Even the smallest young one earns something, or the first find looks broken.
	return math.max(math.min(#pen, 1), math.floor(sum * (1 + bonus * found)))
end
-- Profiles only hold string keys, so a pen is saved as "1", "2" and so on.
function M.read(saved: { [string]: Find }?): { Find }
	local pen = {}
	for i = 1, 60 do
		local find = saved and saved[tostring(i)]
		if not find then
			break
		end
		pen[i] = find
	end
	return pen
end
function M.write(pen: { Find }): { [string]: Find }
	local out = {}
	for i, find in pen do
		out[tostring(i)] = find
	end
	return out
end
-- Where a find goes: a free place, the place of the weakest one, or nowhere.
function M.put(kinds: { any }, pen: { Find }, slots: number, find: Find): (number?, Find?)
	if #pen < slots then
		table.insert(pen, find)
		return #pen, nil
	end
	local weakest, low = 1, math.huge
	for i, f in pen do
		local v = M.value(kinds, f)
		if v < low then
			weakest, low = i, v
		end
	end
	if low < M.value(kinds, find) then
		local old = pen[weakest]
		pen[weakest] = find
		return weakest, old
	end
	return nil, find
end
function M.price(cfg: any, slots: number): number?
	if slots >= cfg.maxSlots then
		return nil
	end
	return math.floor(cfg.slotPrice * cfg.slotGrowth ^ (slots - cfg.slots))
end
function M.away(cfg: any, rate: number, seconds: number): number
	return math.floor(rate * cfg.awayShare * math.clamp(seconds, 0, cfg.awayHours * 3600))
end
return M
