--!strict
local M = {}
--- How likely a wins against b, by their ratings.
function M.chance(a: number, b: number): number
	return 1 / (1 + 10 ^ ((b - a) / 400))
end
--- What a wins by beating b. Beating somebody stronger gives more.
function M.gain(a: number, b: number, k: number, score: number): number
	return math.floor(k * (score - M.chance(a, b)) + 0.5)
end
function M.mean(list: { number }): number
	local n = 0
	for _, one in list do
		n += one
	end
	return if #list > 0 then n / #list else 0
end
--- The division of a rating, and how far it is to the next from 0 to 1.
function M.division(list: { any }, rating: number): (number, number)
	local at = 1
	for i, one in list do
		if rating >= one.from then
			at = i
		end
	end
	local next_ = list[at + 1]
	return at, if next_ then math.clamp((rating - list[at].from) / (next_.from - list[at].from), 0, 1) else 1
end
--- Pairs the ones whose ratings are nearest. Who waits long takes anybody.
function M.pairs(list: { any }, now: number, width: number): { { any } }
	local sorted = table.clone(list) :: { any }
	table.sort(sorted, function(a: any, b: any): boolean
		return a.rating < b.rating
	end)
	local out = {}
	local i = 1
	while i < #sorted do
		local a, b = sorted[i], sorted[i + 1]
		local open = width * (1 + math.max(now - a.since, now - b.since) / 10)
		if b.rating - a.rating <= open then
			table.insert(out, { a.who, b.who })
			i += 2
		else
			i += 1
		end
	end
	return out
end
return M
