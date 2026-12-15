--!strict
local M = {}
function M.push(q: any, v: any, limit: number)
	if #q >= limit then
		table.remove(q, 1)
	end
	table.insert(q, v)
end
return M
