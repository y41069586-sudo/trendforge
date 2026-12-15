--!strict
local M = {}
function M.line(values: any)
	local out = {}
	for _, key in { "HP", "Stamina", "Battery", "Coins" } do
		if values[key] ~= nil then
			table.insert(out, key .. " " .. math.floor(values[key]))
		end
	end
	return table.concat(out, "   ")
end
return M
