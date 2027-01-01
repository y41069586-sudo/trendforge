--!strict
local M = {}
--- Which day and which week it is, the week starts on Monday.
function M.when(now: number): (number, number)
	local day = now // 86400
	return day, (day + 3) // 7
end
--- The tasks of a span: the same for the whole day, others the next.
function M.draw(pool: { any }, span: string, n: number, seed: number, hash: (number, number?, number?) -> number): { any }
	local rest = {}
	for _, task in pool do
		if task.span == span then
			table.insert(rest, task)
		end
	end
	local out = {}
	while #out < n and #rest > 0 do
		local i = 1 + math.floor(hash(seed, #out + 1, 7) * #rest)
		table.insert(out, table.remove(rest, math.min(i, #rest)))
	end
	return out
end
return M
