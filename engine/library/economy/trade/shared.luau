--!strict
local M = {}
export type Find = { kind: number, coat: string? }
-- Takes the chosen places out of a pen and adds what comes in. The finds have to
-- be the ones both sides saw, and the pen has to have room.
function M.exchange(pen: { Find }, give: { [number]: Find }, get: { Find }, slots: number): { Find }?
	local out: { Find } = {}
	local matched, wanted = 0, 0
	for _ in give do
		wanted += 1
	end
	for i, find in pen do
		local seen = give[i]
		if not seen then
			table.insert(out, find)
		elseif seen.kind == find.kind and seen.coat == find.coat then
			matched += 1
		end
	end
	if matched ~= wanted then
		return nil
	end
	for _, find in get do
		table.insert(out, { kind = find.kind, coat = find.coat })
	end
	return if #out <= slots then out else nil
end
export type Deal = { version: number, changed: number, ready: { boolean }, give: { { [number]: Find } } }
function M.deal(now: number): Deal
	return { version = 1, changed = now, ready = { false, false }, give = { {}, {} } }
end
function M.count(give: { [number]: Find }): number
	local n = 0
	for _ in give do
		n += 1
	end
	return n
end
-- Every change starts a new version and nobody has agreed to it yet.
function M.put(deal: Deal, side: number, index: number, find: Find?, most: number, now: number): boolean
	if find and not deal.give[side][index] and M.count(deal.give[side]) >= most then
		return false
	end
	deal.give[side][index] = find :: any
	deal.version += 1
	deal.changed = now
	deal.ready = { false, false }
	return true
end
function M.agree(deal: Deal, side: number, version: number, now: number, pause: number): boolean
	local empty = M.count(deal.give[1]) + M.count(deal.give[2]) == 0
	if empty or version ~= deal.version or now - deal.changed < pause then
		return false
	end
	deal.ready[side] = true
	return true
end
return M
