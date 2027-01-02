--!strict
local M = {}
--- Places for a list of {who, name, value}, best first. Equal values share a place.
function M.places(list: { any }, least: boolean?): { any }
	local out: { any } = {}
	for _, one in list do
		table.insert(out, table.clone(one))
	end
	table.sort(out, function(a: any, b: any): boolean
		if a.value == b.value then
			return a.name < b.name
		end
		return if least then a.value < b.value else a.value > b.value
	end)
	for i, one in out do
		one.place = if i > 1 and out[i - 1].value == one.value then out[i - 1].place else i
	end
	return out
end
return M
