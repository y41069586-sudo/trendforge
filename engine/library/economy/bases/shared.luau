--!strict
local M = {}
--- What a list of things brings each second.
function M.income(list: { string }, kinds: { [string]: any }, factor: number): number
	local n = 0
	for _, key in list do
		local kind = kinds[key]
		n += if kind then kind.income else 0
	end
	return n * factor
end
--- What was earned while away, at most for some hours and only a share of it.
function M.away(income: number, seconds: number, hours: number, share: number): number
	return math.floor(income * math.clamp(seconds, 0, hours * 3600) * share)
end
--- Where stand i is on a base that looks ahead: two rows along the sides.
function M.stand(i: number, count: number, wide: number, long: number): Vector3
	local each = math.ceil(count / 2)
	local side = if i % 2 == 1 then -1 else 1
	local row = (i - 1) // 2
	return Vector3.new(side * wide * 0.33, 0, long / 2 - (row + 0.5) * (long * 0.82 / each) - long * 0.04)
end
return M
