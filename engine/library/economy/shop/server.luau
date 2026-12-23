--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.Purchased = ctx.shared["core/signal"].new()
	local inventory = ctx.systems["player/inventory"]
	local save = ctx.systems["core/save"]
	local function publish(p: Player)
		local d = save:Get(p)
		local list = {}
		for key in (d and d.upgrades) or {} do
			table.insert(list, key)
		end
		table.sort(list)
		p:SetAttribute("Owned", table.concat(list, ","))
	end
	save.Ready:Connect(publish)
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
			publish(p)
			S.Purchased:Fire(p, row.key)
		end
		return ok
	end)
end
return S
