--!strict
local M = {}
function M.unlock(d: any, keys: any, levers: any, code: string): boolean
	if d.open or (d.key and not keys[d.key]) or (d.lever and not levers[d.lever]) or (d.code and code ~= d.code) then
		return false
	end
	d.open = true
	return true
end
return M
