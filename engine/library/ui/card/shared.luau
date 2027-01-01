--!strict
local M = {}
export type Choice = { key: string, text: string?, color: string?, icon: string?, off: boolean? }
--- May somebody answer this on that card?
function M.allowed(spec: any, key: string): boolean
	if spec.close and key == "close" then
		return true
	end
	for _, list in { spec.choices or {}, spec.cells or {} } do
		for _, one in list :: { Choice } do
			if one.key == key then
				return not one.off
			end
		end
	end
	return spec.field ~= nil and #key > 0 and #key <= 80
end
--- Two cards of the same build can change their words without being built again.
function M.same(a: any, b: any): boolean
	if a.place ~= b.place or a.field ~= b.field or (a.title == nil) ~= (b.title == nil) or (a.about == nil) ~= (b.about == nil) or a.columns ~= b.columns or (a.till == nil) ~= (b.till == nil) then
		return false
	end
	for _, name in { "sides", "choices", "cells", "rows" } do
		local x, y = a[name] or {}, b[name] or {}
		if #x ~= #y then
			return false
		end
		for i, one in x do
			if one.key ~= y[i].key or one.icon ~= y[i].icon then
				return false
			end
		end
	end
	return true
end
--- Lines a text needs in a width, roughly as bold letters run.
function M.lines(text: string, size: number, wide: number): number
	local n = 0
	for _, part in string.split(text, "\n") do
		n += math.max(1, math.ceil((utf8.len(part) or #part) * size * 0.56 / math.max(1, wide)))
	end
	return n
end
--- How many buttons stand in a row, and how wide each is.
function M.wrap(n: number, wide: number, least: number, gap: number): (number, number)
	local each = math.clamp(math.floor((wide + gap) / (least + gap)), 1, math.max(1, n))
	return each, math.floor((wide + gap) / each) - gap
end
return M
