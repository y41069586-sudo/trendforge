--!strict
-- The draw. The rarest kind is tried first, the most common one takes the rest.
local M = {}
export type Kind = { key: string, name: string, odds: number, color: string, look: string, coins: number }
-- From the rarest to the most common one.
function M.order(kinds: { Kind }): { Kind }
	local list = table.clone(kinds)
	table.sort(list, function(a: Kind, b: Kind)
		return if a.odds == b.odds then a.key < b.key else a.odds > b.odds
	end)
	return list
end
-- `dice` gives a number from 0 to 1 for each try.
function M.draw(list: { Kind }, luck: number, dice: () -> number): Kind
	for i = 1, #list - 1 do
		if dice() < math.min(1, luck / list[i].odds) then
			return list[i]
		end
	end
	return list[#list]
end
-- How likely each kind really is with this luck. All of them together are 1, so
-- what the window says is what happens.
function M.chances(list: { Kind }, luck: number): { [string]: number }
	local out, left = {}, 1
	for i, kind in list do
		local share = if i == #list then left else left * math.min(1, luck / kind.odds)
		out[kind.key] = share
		left -= share
	end
	return out
end
function M.find(list: { Kind }, key: any): Kind?
	for _, kind in list do
		if kind.key == key then
			return kind
		end
	end
	return nil
end
-- How many rolls are left until the lucky one, 0 when the next one is it.
function M.until_(count: number, every: number): number
	if every <= 0 then
		return -1
	end
	return every - 1 - count % every
end
function M.odds(chance: number): string
	if chance <= 0 then
		return "not now"
	end
	local n = 1 / chance
	if n < 9.95 then
		return "1 in " .. (string.format("%.1f", n):gsub("%.0$", ""))
	end
	local text = string.format("%.0f", n)
	local out = text:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	return "1 in " .. (if out:sub(1, 1) == "," then out:sub(2) else out)
end
return M
