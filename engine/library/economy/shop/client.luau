--!strict
-- One window for everything that can be bought, with coins or Robux. The style
-- of the game decides how: coloured cards with the next goal on top, a book with
-- slots and a page for the chosen thing, or a quiet board with one confirmation.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
type Ware = {
	key: string,
	name: string,
	about: string,
	icon: string,
	price: number,
	robux: boolean,
	mine: boolean,
	section: string,
	index: number,
	system: any,
}
local picked = 1
-- Buttons that change when the coins do.
local prices: { { button: TextButton, ware: Ware } } = {}

function S:Init(cfg: any, ctx: any)
	S.ctx = ctx
	S.offers = cfg.offers
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function coins(): number
	return tonumber(player:GetAttribute("Coins")) or 0
end
-- Outlined letters allow a bright green, plain white ones need a deeper one.
local function green(): Color3
	return if S.style.cfg.lettering > 0 then Color3.fromRGB(54, 190, 72) else Color3.fromRGB(30, 132, 56)
end
local function wares(): { Ware }
	local systems = S.ctx.systems
	local list: { Ware } = {}
	local owned = string.split(tostring(player:GetAttribute("Owned") or ""), ",")
	local function add(section: string, key: string, name: string, about: string, icon: string, price: number, mine: boolean, index: number, system: any)
		local face = if icon ~= "" then icon else S.icons.rules.face(name, about)
		table.insert(list, {
			key = key,
			name = name,
			about = about,
			icon = face,
			price = price,
			robux = system ~= nil,
			mine = mine,
			section = section,
			index = index,
			system = system,
		})
	end
	for i, offer in S.offers do
		local keep = offer.kind == "upgrade"
		add(if keep then "Upgrades" else "Supplies", offer.key, offer.label, offer.about, offer.icon, offer.price, keep and table.find(owned, offer.key) ~= nil, i, nil)
	end
	for id, rows in
		{
			["monetization/passes"] = S.ctx.monetization.gamePasses,
			["monetization/products"] = S.ctx.monetization.products,
		} :: { [string]: any }
	do
		if systems[id] then
			for i, item in rows do
				add("With Robux", item.key, item.name, item.description or "", "", item.priceRobux, false, 1000 + i + (if id == "monetization/products" then 100 else 0), systems[id])
			end
		end
	end
	table.sort(list, function(a: Ware, b: Ware)
		return a.index < b.index
	end)
	return list
end
local function tag(ware: Ware): string
	return if ware.robux then ware.price .. " Robux" else S.short(ware.price)
end
local function buy(ware: Ware, button: TextButton, window: any)
	local style = S.style
	local before = if button.Name == "Take" then `Take for {tag(ware)}` else tag(ware)
	local function say(text: string)
		button.Text = text
		task.delay(1.2, function()
			if button.Parent then
				button.Text = before
			end
		end)
	end
	if ware.robux then
		if not ware.system:Prompt(ware.key) then
			style:Act("deny", button)
			say("Not on sale yet")
		end
		return
	end
	local missing = ware.price - coins()
	if missing > 0 then
		style:Act("deny", button)
		style:Shake(button)
		say(`{S.short(missing)} more`)
		return
	end
	S.ctx.systems["core/net"]:Ask("buy", { index = ware.index }, function(ok)
		if not ok then
			style:Act("deny", button)
			style:Shake(button)
			say("Not now")
			return
		end
		style:Act("buy", button)
		if button.Parent then
			S.dock:Coins(button)
			say(if style.cfg.frame == "bare" then "Taken" else "Yours!")
		end
		task.delay(0.55, function()
			window:Refresh()
		end)
	end)
end
-- Green when the coins are there, grey until then.
local function tint(button: TextButton, ware: Ware)
	local style = S.style
	local c = style.colors
	local tone: Color3
	if ware.robux then
		tone = c.second
	elseif ware.price <= coins() then
		tone = if style.cfg.variety >= 0.3 then green() else c.accent
	else
		tone = c.panel:Lerp(c.ink, 0.24)
	end
	button:SetAttribute("Tone", tone)
end
local function price(parent: Instance, ware: Ware, window: any): TextButton
	local button: TextButton
	button = S.dock:Action(parent, tag(ware), true, function()
		buy(ware, button, window)
	end, S.style.colors.accent)
	button.Name = "Buy"
	button:SetAttribute("Act", "none")
	if not ware.robux then
		-- The coin stands on the left of the number.
		local view = S.icons:Make(button, "coin")
		view.Size = UDim2.fromOffset(28, 28)
		view.AnchorPoint = Vector2.new(0, 0.5)
		view.Position = UDim2.new(0, 6, 0.5, -math.ceil(S.style.cfg.depth / 2))
		view.ZIndex = 4
		button:SetAttribute("Inset", 32)
	end
	tint(button, ware)
	table.insert(prices, { button = button, ware = ware })
	return button
end
local function yours(parent: Instance, color: Color3, extent: UDim2, at: UDim2)
	local label = S.dock:Print(parent, color, "title", "Yours", extent, at, 18)
	label.Name = "Mine"
	label.TextTransparency = 0.15
end

local function cards(body: ScrollingFrame, window: any, list: { Ware })
	local dock, style, icons = S.dock, S.style, S.icons
	dock:List(body, 10)
	local order = 0
	-- What comes next, with the way there, is the first thing to see.
	local goal: Ware? = nil
	for _, ware in list do
		if not ware.robux and not ware.mine and ware.section == "Upgrades" and (not goal or ware.price < goal.price) then
			goal = ware
		end
	end
	if goal then
		order += 1
		local tone = style.colors.panel:Lerp(style.colors.accent, 0.28 + 0.5 * style.cfg.variety)
		local f, color = dock:Slab(body, UDim2.new(1, -12, 0, 112), 0, tone)
		f.Name = "Next"
		f.LayoutOrder = order
		local view = icons:Make(f, goal.icon, { color = style.colors.second })
		view.Size = UDim2.fromOffset(112, 112)
		view.Position = UDim2.fromOffset(6, -4)
		local ready = coins() >= goal.price
		dock:Print(f, color, "soft", if ready then "Ready for you" else "Your next goal", UDim2.new(1, -290, 0, 20), UDim2.fromOffset(128, 10), 15)
		dock:Print(f, color, "title", goal.name, UDim2.new(1, -290, 0, 32), UDim2.fromOffset(128, 29), 26)
		dock:Print(f, color, "soft", goal.about, UDim2.new(1, -290, 0, 20), UDim2.fromOffset(128, 61), 15)
		local track = dock:Card(f, UDim2.new(1, -290, 0, 12), color:Lerp(Color3.new(0, 0, 0), 0.5))
		track.Name = "Track"
		track.Position = UDim2.fromOffset(128, 88)
		local fill = dock:Card(track, UDim2.fromScale(math.clamp(coins() / goal.price, 0.04, 1), 1), if style.cfg.variety >= 0.3 then green() else style.colors.accent)
		fill.Name = "Fill"
		local button = price(f, goal, window)
		dock:Side(button, 136, 54)
	end
	local n = 0
	local section = ""
	local grid: Frame
	local count = 0
	for _, ware in list do
		if ware == goal and #list > 1 then
			continue
		end
		if ware.section ~= section then
			section = ware.section
			order += 1
			local head = dock:Label(body, "title", style:Words(section), UDim2.new(1, -12, 0, 26), UDim2.new(), 20)
			head.Name = "Section"
			head.LayoutOrder = order
			head.TextXAlignment = Enum.TextXAlignment.Left
			order += 1
			grid = Instance.new("Frame")
			grid.Name = "Grid" .. order
			grid.BackgroundTransparency = 1
			grid.LayoutOrder = order
			grid.Parent = body
			count = 0
		end
		n += 1
		local column, line = count % 2, count // 2
		count += 1
		grid.Size = UDim2.new(1, -12, 0, (line + 1) * 122 - 10)
		local mine = ware.mine
		local tone = if mine then style.colors.panel:Lerp(style.colors.ink, 0.08) else nil
		local f, color = dock:Slab(grid, UDim2.new(0.5, -5, 0, 112), n, tone)
		f.Name = "Offer" .. n
		f.Position = UDim2.new(0.5 * column, 5 * column, 0, line * 122)
		local view = icons:Make(f, ware.icon, { color = if style.cfg.variety > 0.6 then Color3.new(1, 1, 1):Lerp(style:Tile(n + 2), 0.8) else nil })
		view.Size = UDim2.fromOffset(82, 82)
		view.Position = UDim2.fromOffset(2, 14)
		dock:Print(f, color, "title", ware.name, UDim2.new(1, -96, 0, 25), UDim2.fromOffset(88, 6), 19)
		dock:Print(f, color, "soft", ware.about, UDim2.new(1, -96, 0, 32), UDim2.fromOffset(88, 31), 14)
		if mine then
			yours(f, color, UDim2.new(1, -96, 0, 28), UDim2.fromOffset(88, 74))
		else
			local button = price(f, ware, window)
			button.Position = UDim2.fromOffset(88, 67)
			button.Size = UDim2.new(1, -98, 0, 38)
		end
	end
end

-- Slots on the left page, the chosen thing on the right one.
local function book(body: Frame, window: any, list: { Ware })
	local dock, style, icons = S.dock, S.style, S.icons
	local c = style.colors
	picked = math.clamp(picked, 1, #list)
	local left = Instance.new("ScrollingFrame")
	left.Name = "Slots"
	left.Size = UDim2.new(0.54, -8, 1, 0)
	left.BackgroundTransparency = 1
	left.BorderSizePixel = 0
	left.ScrollBarThickness = 5
	left.ScrollBarImageColor3 = c.edge
	left.AutomaticCanvasSize = Enum.AutomaticSize.Y
	left.CanvasSize = UDim2.new()
	left.Parent = body
	for i, ware in list do
		local column, line = (i - 1) % 3, (i - 1) // 3
		local slot = Instance.new("TextButton")
		slot.Name = "Slot" .. i
		slot.Text = ""
		slot.Size = UDim2.new(1 / 3, -10, 0, 98)
		slot.Position = UDim2.new(column / 3, 4, 0, 4 + line * 106)
		style:Button(slot, false, if i == picked then c.panel:Lerp(c.accent, 0.45) else c.panel:Lerp(c.edge, 0.1))
		local view = icons:Make(slot, ware.icon)
		view.AnchorPoint = Vector2.new(0.5, 0)
		view.Position = UDim2.new(0.5, 0, 0, 2)
		view.Size = UDim2.fromOffset(70, 70)
		view.ZIndex = 2
		local label = dock:Label(slot, "body", if ware.mine then "Yours" else tag(ware), UDim2.new(1, -8, 0, 20), UDim2.fromOffset(4, 70), 15)
		label.ZIndex = 4
		slot.Activated:Connect(function()
			picked = i
			window:Refresh()
		end)
		slot.Parent = left
	end
	local crease = Instance.new("Frame")
	crease.Name = "Crease"
	crease.BorderSizePixel = 0
	crease.BackgroundColor3 = c.edge
	crease.BackgroundTransparency = 0.5
	crease.Position = UDim2.new(0.54, 4, 0, 0)
	crease.Size = UDim2.new(0, 2, 1, 0)
	crease.Parent = body
	local page = Instance.new("Frame")
	page.Name = "Page"
	page.BackgroundTransparency = 1
	page.Position = UDim2.new(0.54, 18, 0, 0)
	page.Size = UDim2.new(0.46, -22, 1, 0)
	page.Parent = body
	local ware = list[picked]
	local view = icons:Make(page, ware.icon)
	view.AnchorPoint = Vector2.new(0.5, 0)
	view.Position = UDim2.fromScale(0.5, 0)
	view.Size = UDim2.new(1, 0, 1, -128)
	dock:Label(page, "title", ware.name, UDim2.new(1, 0, 0, 32), UDim2.new(0, 0, 1, -126), 25)
	dock:Label(page, "soft", ware.about, UDim2.new(1, 0, 0, 36), UDim2.new(0, 0, 1, -94), 16)
	if ware.mine then
		dock:Label(page, "title", "Yours", UDim2.new(1, 0, 0, 40), UDim2.new(0, 0, 1, -48), 20)
	else
		local button = price(page, ware, window)
		button.Position = UDim2.new(0, 0, 1, -50)
		button.Size = UDim2.new(1, 0, 0, 46)
	end
	icons:Wiggle(view)
end

-- Lines without colour. Choosing and taking are two steps.
local function board(body: Frame, window: any, list: { Ware })
	local dock, style, icons = S.dock, S.style, S.icons
	local c = style.colors
	picked = math.clamp(picked, 1, #list)
	local rows = Instance.new("ScrollingFrame")
	rows.Name = "Lines"
	rows.Size = UDim2.new(1, 0, 1, -56)
	rows.BackgroundTransparency = 1
	rows.BorderSizePixel = 0
	rows.ScrollBarThickness = 3
	rows.ScrollBarImageColor3 = c.soft
	rows.AutomaticCanvasSize = Enum.AutomaticSize.Y
	rows.CanvasSize = UDim2.new()
	rows.Parent = body
	dock:List(rows, 6)
	for i, ware in list do
		local line = Instance.new("TextButton")
		line.Name = "Line" .. i
		line.Text = ""
		line.LayoutOrder = i
		line.Size = UDim2.new(1, -14, 0, 56)
		style:Button(line, false, if i == picked then c.panel:Lerp(c.ink, 0.2) else c.panel:Lerp(c.ink, 0.04))
		line.BackgroundTransparency = if i == picked then 0.25 else 0.6
		local edge = Instance.new("UIStroke")
		edge.Name = "Line"
		edge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		edge.Color = c.ink
		edge.Transparency = if i == picked then 0.25 else 0.78
		edge.Parent = line
		local view = icons:Make(line, ware.icon, { color = c.accent })
		view.Position = UDim2.fromOffset(6, 2)
		view.Size = UDim2.fromOffset(52, 52)
		local name = dock:Label(line, "title", ware.name, UDim2.new(1, -200, 0, 26), UDim2.fromOffset(68, 5), 20)
		name.TextXAlignment = Enum.TextXAlignment.Left
		local about = dock:Label(line, "soft", ware.about, UDim2.new(1, -200, 0, 20), UDim2.fromOffset(68, 30), 15)
		about.TextXAlignment = Enum.TextXAlignment.Left
		local cost = dock:Label(line, "title", if ware.mine then "taken" else tag(ware), UDim2.fromOffset(110, 30), UDim2.new(1, -122, 0.5, -15), 21)
		cost.TextXAlignment = Enum.TextXAlignment.Right
		if ware.mine or (not ware.robux and ware.price > coins()) then
			cost.TextColor3 = c.soft
		end
		line.Activated:Connect(function()
			picked = i
			window:Refresh()
		end)
		line.Parent = rows
	end
	local ware = list[picked]
	local take: TextButton
	take = dock:Action(body, if ware.mine then "Already yours" else `Take for {tag(ware)}`, true, function()
		if not ware.mine then
			buy(ware, take, window)
		end
	end)
	take.Name = "Take"
	take:SetAttribute("Act", if ware.mine then "press" else "none")
	take.Position = UDim2.new(0, 4, 1, -46)
	take.Size = UDim2.new(1, -18, 0, 42)
end

local layouts: { [string]: any } = { cards = cards, book = book, board = board }
local function fill(body: any, window: any)
	table.clear(prices)
	local list = wares()
	if #list == 0 then
		S.dock:Label(body, "body", "Nothing for sale yet", UDim2.new(1, 0, 0, 40), UDim2.new(), 18)
		return
	end
	layouts[S.style.cfg.catalog](body, window, list)
end
function S:Open()
	S.window:Open()
end
function S:Start()
	S.dock = S.ctx.systems["ui/dock"]
	local count = #S.offers + #S.ctx.monetization.gamePasses + #S.ctx.monetization.products
	S.window = S.dock:Window({
		id = "Shop",
		label = "Shop",
		icon = "shop",
		order = 1,
		fill = fill,
		wallet = true,
		still = S.style.cfg.catalog ~= "cards",
		-- A short list gets a small board instead of an empty one.
		high = if S.style.cfg.catalog == "board" then 150 + math.max(2, count) * 62 else nil,
	})
	player:GetAttributeChangedSignal("Coins"):Connect(function()
		for _, p in prices do
			if p.button.Parent then
				tint(p.button, p.ware)
			end
		end
	end)
	-- A dot on the button when something new is within reach.
	while true do
		local n = 0
		local owned = string.split(tostring(player:GetAttribute("Owned") or ""), ",")
		for _, offer in S.offers do
			if offer.kind == "upgrade" and offer.price <= coins() and not table.find(owned, offer.key) then
				n += 1
			end
		end
		S.window:Badge(if n > 0 then tostring(n) else nil)
		task.wait(1)
	end
end
return S
