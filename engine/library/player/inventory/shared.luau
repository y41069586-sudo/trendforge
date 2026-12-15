--!strict
local M = {}
function M.add(d: any, cfg: any, key: string, n: number)
	if #key == 0 or #key > 64 or n % 1 ~= 0 or n <= 0 then
		return false
	end
	d.items = d.items or {}
	local before = d.items[key] or 0
	if before + n > cfg.stack then
		return false
	end
	if before == 0 then
		local slots = 0
		for _ in d.items do
			slots += 1
		end
		if slots >= cfg.slots then
			return false
		end
	end
	d.items[key] = before + n
	return true
end
function M.take(d: any, key: string)
	if not d.items or not d.items[key] then
		return false
	end
	d.items[key] -= 1
	if d.items[key] == 0 then
		d.items[key] = nil
		if d.equipped == key then
			d.equipped = nil
		end
	end
	return true
end
return M
