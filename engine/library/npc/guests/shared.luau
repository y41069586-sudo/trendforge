--!strict
local M = {}
--- What a guest pays: its price, more for quick service, by how much it is worth.
function M.pay(prices: number, pay: number, tip: number, left: number): number
	return math.max(1, math.round(prices * pay * (1 + tip * math.clamp(left, 0, 1))))
end
--- Stars from 0 to 5: the last ones count most. share is the patience that was left, 0 when it left angry.
function M.rating(had: number, share: number): number
	local stars = if share <= 0 then 0 else 2.5 + 2.5 * math.min(1, share * 1.4)
	return had + (stars - had) * 0.15
end
--- Seconds until the next guest: a good name brings more, a bad one fewer.
function M.every(every: number, rating: number): number
	return every * (1.5 - rating / 5)
end
--- What a guest wants: up to n different things out of the list.
function M.wishes(things: { any }, likes: string, n: number, roll: () -> number): { { key: string, amount: number } }
	local may = {}
	for _, one in things do
		if likes == "" or table.find(string.split(likes, " "), one.key) then
			table.insert(may, one)
		end
	end
	local out = {}
	for _ = 1, math.min(#may, 1 + math.floor(roll() * n * 0.999)) do
		local all = 0
		for _, one in may do
			all += one.weight
		end
		local at = roll() * all * 0.99999
		for i, one in may do
			if at < one.weight then
				table.insert(out, { key = one.key, amount = 1 })
				table.remove(may, i)
				break
			end
			at -= one.weight
		end
	end
	return out
end
return M
