--!strict
local M = {}
function M.upgrade(d: any, key: string)
	d.upgrades = d.upgrades or {}
	if d.upgrades[key] then
		return false
	end
	d.upgrades[key] = true
	return true
end
return M
