--!strict
local M = {}
function M.lines(rows: any)
	local out = { "High scores" }
	for i, row in rows do
		table.insert(out, "#" .. i .. "   " .. row.value)
	end
	return table.concat(out, "\n")
end
return M
