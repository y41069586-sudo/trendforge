--!strict
-- One window for everything that can be bought, with coins or Robux.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.ctx = ctx
	S.offers = cfg.offers
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function row(body: Instance, order: number, name: string, about: string, price: string, main: boolean, buy: (TextButton) -> ())
	local dock = S.dock
	local card = dock:Card(body, UDim2.new(1, -8, 0, 58))
	card.Name = "Offer" .. order
	card.LayoutOrder = order
	local label = dock:Label(card, "title", name, UDim2.new(1, -170, 0, if about == "" then 44 else 26), UDim2.fromOffset(14, 5), 18)
	label.TextXAlignment = Enum.TextXAlignment.Left
	if about ~= "" then
		local more = dock:Label(card, "soft", about, UDim2.new(1, -170, 0, 20), UDim2.fromOffset(14, 32), 15)
		more.TextXAlignment = Enum.TextXAlignment.Left
	end
	local button: TextButton
	button = dock:Action(card, price, main, function()
		buy(button)
	end)
	button.AnchorPoint = Vector2.new(1, 0.5)
	button.Position = UDim2.new(1, -10, 0.5, 0)
	button.Size = UDim2.fromOffset(138, 36)
end
local function owned(key: string): boolean
	return table.find(string.split(tostring(player:GetAttribute("Owned") or ""), ","), key) ~= nil
end
local function fill(body: ScrollingFrame, window: any)
	local systems = S.ctx.systems
	local list = Instance.new("UIListLayout")
	list.Padding = UDim.new(0, 8)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = body
	local order = 0
	for i, offer in S.offers do
		order += 1
		local mine = offer.kind == "upgrade" and owned(offer.key)
		local price = S.short(offer.price) .. " Coins"
		row(body, order, offer.label, offer.about or "", if mine then "Yours" else price, not mine, function(button)
			if mine then
				return
			end
			systems["core/net"]:Ask("buy", { index = i }, function(ok)
				if ok and offer.kind == "upgrade" then
					task.wait(0.2)
					window:Refresh()
					return
				end
				button.Text = if ok then "Bought" else "Too few coins"
				task.delay(1.2, function()
					if button.Parent then
						button.Text = price
					end
				end)
			end)
		end)
	end
	local function prompts(system: any, rows: any)
		if not system then
			return
		end
		for _, item in rows do
			order += 1
			row(body, order, item.name, item.description or "", item.priceRobux .. " Robux", false, function(button)
				if not system:Prompt(item.key) then
					button.Text = "Not on sale yet"
				end
			end)
		end
	end
	prompts(systems["monetization/passes"], S.ctx.monetization.gamePasses)
	prompts(systems["monetization/products"], S.ctx.monetization.products)
end
function S:Open()
	S.window:Open()
end
function S:Start()
	S.dock = S.ctx.systems["ui/dock"]
	S.window = S.dock:Window({ id = "Shop", label = "Shop", icon = "shop", order = 1, fill = fill })
end
return S
