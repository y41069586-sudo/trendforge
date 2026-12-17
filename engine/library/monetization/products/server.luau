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
	game:GetService("MarketplaceService").ProcessReceipt = S.rules.receiptHandler(ids, function(userId: number)
		return game:GetService("Players"):GetPlayerByUserId(userId)
	end, function(p: Player, update: any)
		return S.save:Commit(p, update)
	end, function(p: Player, key: string)
		S.Credited:Fire(p, key)
	end, Enum.ProductPurchaseDecision.NotProcessedYet, Enum.ProductPurchaseDecision.PurchaseGranted)
end
return S
