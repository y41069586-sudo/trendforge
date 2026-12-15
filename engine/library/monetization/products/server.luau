--!strict
local S = {} :: any
function S:Spend(p: Player, key: string): boolean
	return S.save:Commit(p, function(data)
		return S.rules.spend(data, key)
	end)
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["monetization/products"]
	S.save = ctx.systems["core/save"]
	S.Credited = ctx.shared["core/signal"].new()
	local ids, keys = {}, {}
	for _, product in ctx.monetization.products do
		keys[product.key] = true
	end
	for _, entry in cfg.entries do
		assert(keys[entry.key] and not ids[entry.id], "invalid product")
		keys[entry.key] = nil
		ids[entry.id] = entry.key
	end
	game:GetService("MarketplaceService").ProcessReceipt = function(info)
		local p = game:GetService("Players"):GetPlayerByUserId(info.PlayerId)
		local key = ids[info.ProductId]
		local pending = Enum.ProductPurchaseDecision.NotProcessedYet
		if not p or not key then
			return pending
		end
		local fresh = false
		local ok = S.save:Commit(p, function(data)
			fresh = S.rules.credit(data, tostring(info.PurchaseId), key)
			return true
		end)
		if not ok then
			return pending
		end
		if fresh then
			S.Credited:Fire(p, key)
		end
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
end
return S
