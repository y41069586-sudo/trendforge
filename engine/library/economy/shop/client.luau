--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.ctx = ctx
	S.offers = cfg.offers
end
function S:Open()
	local systems = S.ctx.systems
	local labels: { string } = {}
	local actions: { () -> () } = {}
	for i, row in S.offers do
		table.insert(labels, row.label .. " — " .. row.price .. " Coins")
		table.insert(actions, function()
			systems["core/net"]:Request("buy", { index = i })
		end)
	end
	local function prompts(system: any, rows: any)
		if not system then
			return
		end
		for _, row in rows do
			table.insert(labels, row.name .. " (Robux)")
			table.insert(actions, function()
				if not system:Prompt(row.key) then
					systems["ui/menu"]:Show("Unavailable in this test", {}, function() end)
				end
			end)
		end
	end
	prompts(systems["monetization/passes"], S.ctx.monetization.gamePasses)
	prompts(systems["monetization/products"], S.ctx.monetization.products)
	systems["ui/menu"]:Show("Shop", labels, function(i)
		actions[i]()
	end)
end
return S
