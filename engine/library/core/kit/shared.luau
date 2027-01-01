--!strict
-- Small calculations many blocks share.
local M = {}
--- One of a list, each as likely as its weight. roll is 0 to 1.
function M.pick(list: { any }, weight: (any) -> number, roll: number): (any, number)
	local all = 0
	for _, one in list do
		all += math.max(0, weight(one))
	end
	local at = math.min(roll, 0.999999) * all
	for i, one in list do
		local w = math.max(0, weight(one))
		if w > 0 and at < w then
			return one, i
		end
		at -= w
	end
	return nil, 0
end
--- The same numbers always give the same share from 0 to 1.
function M.hash(a: number, b: number?, c: number?): number
	local n = (a * 73856093 + (b or 0) * 19349663 + (c or 0) * 83492791) % 2147483647
	for _ = 1, 3 do
		n = (n * 48271 + 11) % 2147483647
	end
	return n / 2147483647
end
--- A new list in another order.
function M.shuffle(list: { any }, roll: () -> number): { any }
	local out = table.clone(list)
	for i = #out, 2, -1 do
		local k = math.min(i, 1 + math.floor(roll() * i))
		out[i], out[k] = out[k], out[i]
	end
	return out
end
--- 75 is 1:15, for clocks.
function M.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	if s >= 3600 then
		return string.format("%d:%02d:%02d", s // 3600, s % 3600 // 60, s % 60)
	end
	return string.format("%d:%02d", s // 60, s % 60)
end
--- 1234567 is 1.2M, for big sums on signs.
function M.short(n: number): string
	for _, one in { { 1e12, "T" }, { 1e9, "B" }, { 1e6, "M" }, { 1e3, "K" } } :: { any } do
		if n >= one[1] then
			return (string.gsub(string.format("%.1f", n / one[1]), "%.0$", "")) .. one[2]
		end
	end
	return (string.gsub(string.format("%.1f", n), "%.0$", ""))
end
--- The colour most of a thing has, what paint changes. rows are {color, size}, size as volume.
function M.main(rows: { any }): any
	local sum: { [any]: number } = {}
	local best: any = nil
	for _, row in rows do
		sum[row.color] = (sum[row.color] or 0) + row.size
		if best == nil or sum[row.color] > sum[best] then
			best = row.color
		end
	end
	return best
end
return M
