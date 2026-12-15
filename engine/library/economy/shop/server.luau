--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.Purchased = ctx.shared["core/signal"].new()
	local inventory = ctx.systems["player/inventory"]
	ctx.systems["core/net"]:Bind("buy", { index = { kind = "integer", min = 1, max = 40 } }, function(p, data)
		local row = cfg.offers[data.index]
		if not row then
			return false
		end
		local ok = ctx.systems["economy/currency"]:Buy(p, "Coins", row.price, function(d)
			if row.kind == "item" then
				return inventory.rules.add(d, inventory.cfg, row.key, 1)
			end
			return ctx.shared["economy/shop"].upgrade(d, row.key)
		end)
		if ok then
			S.Purchased:Fire(p, row.key)
		end
		return ok
	end)
end
return S
