--!strict
local M = {}
function M.page(total: number, size: number, page: number)
	local out = {}
	for i = (page - 1) * size + 1, math.min(total, page * size) do
		table.insert(out, i)
	end
	return out, if page * size >= total then 1 else page + 1
end
return M
