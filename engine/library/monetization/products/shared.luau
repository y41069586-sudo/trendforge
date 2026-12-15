--!strict
local M = {}
function M.credit(data: any, id: string, key: string): boolean
	data.receipts = data.receipts or {}
	if data.receipts[id] then
		assert(data.receipts[id] == key, "receipt conflict")
		return false
	end
	data.credits = data.credits or {}
	data.credits[key] = (data.credits[key] or 0) + 1
	data.receipts[id] = key
	return true
end
function M.spend(data: any, key: string): boolean
	if not data.credits or (data.credits[key] or 0) < 1 then
		return false
	end
	data.credits[key] -= 1
	return true
end
return M
