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
-- Keep the same decision path for MarketplaceService and isolated receipt tests.
function M.receiptHandler(ids: any, player: any, commit: any, notify: any, pending: any, granted: any)
	return function(info: any)
		local p = player(info.PlayerId)
		local key = ids[info.ProductId]
		if not p or not key then
			return pending
		end
		local fresh = false
		local ok = commit(p, function(data: any)
			fresh = M.credit(data, tostring(info.PurchaseId), key)
			return true
		end)
		if not ok then
			return pending
		end
		if fresh then
			notify(p, key)
		end
		return granted
	end
end
return M
