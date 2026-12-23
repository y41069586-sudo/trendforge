--!strict
-- One window for everything that can be bought, with coins or Robux.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.ctx = ctx
	S.offers = cfg.offers
end
local function row(body: Instance, order: number, name: string, price: string, main: boolean, buy: (TextButton) -> ())
	local dock = S.dock
	local card = dock:Card(body, UDim2.new(1, -8, 0, 54))
	card.Name = "Offer" .. order
	card.LayoutOrder = order
	local label = dock:Label(card, "body", name, UDim2.new(1, -170, 1, -14), UDim2.fromOffset(14, 7), 18)
	label.TextXAlignment = Enum.TextXAlignment.Left
	local button: TextButton
	button = dock:Action(card, price, main, function()
		buy(button)
	end)
	button.AnchorPoint = Vector2.new(1, 0.5)
	button.Position = UDim2.new(1, -10, 0.5, 0)
	button.Size = UDim2.fromOffset(138, 36)
end
local function fill(body: ScrollingFrame)
	local systems = S.ctx.systems
	local list = Instance.new("UIListLayout")
	list.Padding = UDim.new(0, 8)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = body
	local order = 0
	for i, offer in S.offers do
		order += 1
		row(body, order, offer.label, offer.price .. " Coins", true, function(button)
			systems["core/net"]:Ask("buy", { index = i }, function(ok)
				local poor = (player:GetAttribute("Coins") or 0) < offer.price
				button.Text = if ok then "Bought" elseif poor then "Too few coins" else "Already yours"
				task.delay(1.2, function()
					if button.Parent then
						button.Text = offer.price .. " Coins"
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
			row(body, order, item.name, "Robux", false, function(button)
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
