--!strict
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local S = {} :: any
local deal: any = nil
local asking: { [number]: string } = {}
local sent: { [number]: boolean } = {}
local news: string? = nil

function S:Init(_cfg: any, ctx: any)
	S.dock = ctx.systems["ui/dock"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.finds = ctx.shared["economy/collection"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	dock:List(body)
	local order = 0
	local function card(name: string, about: string, icon: string?, color: Color3?): Frame
		order += 1
		local c = dock:Row(body, { order = order, title = name, about = about, icon = icon, color = color })
		return c
	end
	local function act(parent: Frame, text: string, main: boolean, topic: string, data: any, after: (() -> ())?)
		local button: TextButton
		button = dock:Act(parent, text, main, function()
			S.net:Ask(topic, data, function(ok)
				if ok then
					if after then
						after()
					end
				elseif button.Parent then
					button.Text = "Not now"
					S.style:Act("deny", button)
					S.style:Shake(button)
					task.delay(1, function()
						if button.Parent then
							button.Text = text
						end
					end)
				end
			end)
		end)
	end
	if player:GetAttribute("CanTrade") ~= true then
		card("Trading is not available", "Roblox does not allow it for this account", "shield")
		return
	end
	if news then
		card(news, "Your last trade", "trade")
	end
	if not deal then
		local some = false
		for _, p in Players:GetPlayers() do
			if p ~= player and p:GetAttribute("CanTrade") == true then
				some = true
				local wants = asking[p.UserId] ~= nil
				local c = card(p.DisplayName, if wants then "wants to trade with you" elseif sent[p.UserId] then "has been asked" else "is on this server", "heart")
				act(c, if wants then "Accept" else "Ask", wants, "trade.ask", { user = p.UserId }, function()
					sent[p.UserId] = true
					asking[p.UserId] = nil
					window:Refresh()
				end)
			end
		end
		if not some then
			card("Nobody to trade with yet", "Other players appear here", "trade")
		end
		return
	end
	local function names(items: { any }): string
		local out = {}
		for _, item in items do
			table.insert(out, item.name)
		end
		return if #out == 0 then "nothing yet" else table.concat(out, ", ")
	end
	local given = {}
	for _, item in deal.mine do
		if item.given then
			table.insert(given, item)
		end
	end
	local top = card(`{deal.with} gives {names(deal.theirs)}`, `You give {names(given)}`, "trade")
	if deal.ready then
		top.Name = "Waiting"
		card("Waiting for " .. deal.with, "Any change takes both confirmations back", "clock")
	else
		act(top, if deal.their then "Confirm too" else "Confirm", true, "trade.ready", { version = deal.version })
	end
	local leave = card("End this trade", "Nobody loses anything", "shield")
	act(leave, "Leave", false, "trade.leave", {})
	for _, item in deal.mine do
		local tier = S.finds.tiers[item.tier]
		local c = card(item.name, `{tier.name}, +{S.short(item.income)}/s`, "egg", Color3.fromHex(tier.color))
		act(c, if item.given then "Take back" else "Offer", not item.given, "trade.put", { index = item.index, on = not item.given })
	end
end
function S:Start()
	local window = S.dock:Window({ id = "Trade", label = "Trade", icon = "trade", order = 5, high = 420, fill = fill })
	S.net.Message:Connect(function(topic, data)
		if topic ~= "trade" then
			return
		end
		if data.from then
			asking[data.from] = data.name
			window:Badge("!")
			window:Refresh()
			return
		end
		if data.over then
			deal, news = nil, data.over
			table.clear(sent)
			window:Badge(nil)
			window:Refresh()
			return
		end
		local opened = deal == nil
		deal, news = data, nil
		if opened then
			window:Open()
		else
			window:Refresh()
		end
	end)
	local function changed()
		if not deal then
			window:Refresh()
		end
	end
	local function watch(p: Player)
		p:GetAttributeChangedSignal("CanTrade"):Connect(changed)
	end
	Players.PlayerAdded:Connect(watch)
	Players.PlayerRemoving:Connect(function(p)
		asking[p.UserId], sent[p.UserId] = nil :: any, nil :: any
		task.defer(changed)
	end)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
end
return S
