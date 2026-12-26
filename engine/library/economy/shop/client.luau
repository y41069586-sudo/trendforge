--!strict
-- One window for everything that can be bought, with coins or Robux. The style
-- of the game decides how: a shelf of tall cards, a calm list with the next goal on
-- top, a book with slots and a page, or a quiet board with one confirmation.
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
-- Money that buys: gold for coins, the green everybody knows for Robux.
local gold = Color3.fromRGB(255, 196, 40)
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
		tone = if style.cfg.variety >= 0.3 then green() else c.second
	elseif ware.price <= coins() then
		tone = if style.cfg.catalog == "shelf" then gold elseif style.cfg.variety >= 0.3 then green() else c.accent
	else
		tone = c.panel:Lerp(c.ink, 0.24)
	end
	button:SetAttribute("Tone", tone)
	-- What is still missing fills up inside the button.
	local face = button:FindFirstChild("Face")
	if style.cfg.catalog == "shelf" and face and not ware.robux then
		local part = math.clamp(coins() / ware.price, 0, 1)
		local fill = face:FindFirstChild("Saved") :: Frame?
		if not fill then
			local new = Instance.new("Frame")
			new.Name = "Saved"
			new.BorderSizePixel = 0
			new.BackgroundColor3 = gold
			new.BackgroundTransparency = 0.45
			style:Round(new)
			new.Parent = face
			fill = new
		end
		if fill then
			fill.Visible = part < 1 and part > 0.08
			fill.Size = UDim2.fromScale(part, 1)
		end
	end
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

-- Tall cards side by side, each a small poster: how rare, what, how it looks,
-- what it does and the price. Tabs above when there is more than one kind.
local chosen: string? = nil
local function shelf(body: Frame, window: any, list: { Ware })
	local dock, style, icons = S.dock, S.style, S.icons
	local c = style.colors
	local kinds: { string } = {}
	for _, ware in list do
		if not table.find(kinds, ware.section) then
			table.insert(kinds, ware.section)
		end
	end
	if not chosen or not table.find(kinds, chosen) then
		chosen = kinds[1]
	end
	local top = 0
	if #kinds > 1 then
		top = 46
		for i, kind in kinds do
			local on = kind == chosen
			local tab = dock:Action(body, kind, on, function()
				chosen = kind
				window:Refresh()
			end, if on then c.accent else c.panel:Lerp(c.ink, 0.16))
			tab.Name = "Tab" .. i
			tab.Size = UDim2.fromOffset(136, 38)
			tab.Position = UDim2.fromOffset(2 + (i - 1) * 144, 3)
		end
	end
	local row = Instance.new("ScrollingFrame")
	row.Name = "Shelf"
	row.Position = UDim2.fromOffset(0, top)
	row.Size = UDim2.new(1, 0, 1, -top)
	row.BackgroundTransparency = 1
	row.BorderSizePixel = 0
	row.ScrollingDirection = Enum.ScrollingDirection.X
	row.ScrollBarThickness = 6
	row.ScrollBarImageColor3 = c.accent
	row.AutomaticCanvasSize = Enum.AutomaticSize.X
	row.CanvasSize = UDim2.new()
	row.Parent = body
	local line = Instance.new("UIListLayout")
	line.FillDirection = Enum.FillDirection.Horizontal
	line.Padding = UDim.new(0, 10)
	line.SortOrder = Enum.SortOrder.LayoutOrder
	line.Parent = row
	local pad = Instance.new("UIPadding")
	pad.PaddingLeft = UDim.new(0, 4)
	pad.PaddingRight = UDim.new(0, 6)
	pad.PaddingTop = UDim.new(0, 4)
	pad.PaddingBottom = UDim.new(0, 12)
	pad.Parent = row
	local shown: { Ware } = {}
	local goal: Ware? = nil
	for _, ware in list do
		if ware.section == chosen then
			table.insert(shown, ware)
			if not ware.robux and not ware.mine and ware.section == "Upgrades" and (not goal or ware.price < goal.price) then
				goal = ware
			end
		end
	end
	local rate = style.cfg.variety
	for i, ware in shown do
		local rank = S.ctx.shared["economy/shop"].rank(i, #shown)
		local own = Color3.fromHex(rank.color)
		-- Restrained games only borrow a little of the colour.
		local tone = c.panel:Lerp(own, math.clamp(0.3 + rate * 0.8, 0.3, 1))
		if ware.mine then
			tone = tone:Lerp(c.panel, 0.55)
		end
		local card, color = dock:Slab(row, UDim2.new(0, 180, 1, 0), i, tone)
		card.Name = "Card" .. i
		-- What is yours moves to the end, what comes next stands in front.
		card.LayoutOrder = i + (if ware.mine then 100 else 0) - (if ware == goal then 50 else 0)
		style:Rays(card, UDim2.fromScale(0.5, 0.46), 176, own:Lerp(Color3.new(1, 1, 1), 0.55))
		-- The picture never has the colour of its card.
		local h, sat = own:ToHSV()
		local apart = if sat < 0.25 then c.accent else Color3.fromHSV((h + 0.42 + (i % 2) * 0.16) % 1, 0.72, 1)
		local view = icons:Make(card, ware.icon, { color = apart })
		view.AnchorPoint = Vector2.new(0.5, 0.5)
		view.Position = UDim2.new(0.5, 0, 0.5, -10)
		view.Size = UDim2.new(1, 10, 1, -124)
		local strip = dock:Card(card, UDim2.new(1, -16, 0, 24), color:Lerp(Color3.new(), 0.38))
		strip.Name = "Rank"
		strip.Position = UDim2.fromOffset(8, 7)
		strip.BackgroundTransparency = 0.25
		local bright = if rank.name == "Secret" then Color3.fromRGB(255, 226, 120) else own:Lerp(Color3.new(1, 1, 1), 0.55)
		local rare = dock:Label(strip, "title", if ware == goal then "Next for you" else rank.name, UDim2.new(1, -8, 1, -2), UDim2.fromOffset(4, 1), 17)
		rare.TextColor3 = bright
		local name = dock:Print(card, color, "title", ware.name, UDim2.new(1, -8, 0, 27), UDim2.fromOffset(4, 33), 22)
		name.TextXAlignment = Enum.TextXAlignment.Center
		local about = dock:Print(card, color, "title", ware.about, UDim2.new(1, -12, 0, 24), UDim2.new(0, 6, 1, -77), 21)
		about.TextXAlignment = Enum.TextXAlignment.Center
		if style.cfg.lettering > 0 then
			about.TextColor3 = bright
		end
		if ware.mine then
			local plate = dock:Card(card, UDim2.new(1, -20, 0, 38), color:Lerp(Color3.new(), 0.4))
			plate.Position = UDim2.new(0, 10, 1, -48)
			local mine = dock:Label(plate, "title", "Yours", UDim2.new(1, -8, 1, -8), UDim2.fromOffset(4, 4), 19)
			mine.Name = "Mine"
			mine.TextColor3 = Color3.fromRGB(150, 240, 130)
		else
			local button = price(card, ware, window)
			button.Position = UDim2.new(0, 10, 1, -50)
			button.Size = UDim2.new(1, -20, 0, 42)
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

-- Fear sells quietly: things on dark ground inside thin worn lines, two beside
-- each other. Choosing and taking are two steps.
local function board(body: Frame, window: any, list: { Ware })
	local dock, style, icons = S.dock, S.style, S.icons
	local c = style.colors
	picked = math.clamp(picked, 1, #list)
	local rows = Instance.new("ScrollingFrame")
	rows.Name = "Lines"
	rows.Size = UDim2.new(1, 0, 1, -64)
	rows.BackgroundTransparency = 1
	rows.BorderSizePixel = 0
	rows.ScrollBarThickness = 3
	rows.ScrollBarImageColor3 = c.soft
	rows.AutomaticCanvasSize = Enum.AutomaticSize.Y
	rows.CanvasSize = UDim2.new()
	rows.Parent = body
	for i, ware in list do
		local on = i == picked
		local column, at = (i - 1) % 2, (i - 1) // 2
		local line = Instance.new("TextButton")
		line.Name = "Line" .. i
		line.Text = ""
		line.Position = UDim2.new(0.5 * column, 3 + 2 * column, 0, 3 + at * 78)
		line.Size = UDim2.new(0.5, -10, 0, 70)
		style:Button(line, false, c.panel:Lerp(c.ink, if on then 0.16 else 0.03))
		line.BackgroundTransparency = if on then 0.1 else 0.45
		local round = line:FindFirstChildOfClass("UICorner")
		if round then
			round.CornerRadius = UDim.new(0, 5)
		end
		local edge = Instance.new("UIStroke")
		edge.Name = "Line"
		edge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		edge.Color = c.ink
		edge.Thickness = if on then 2 else 1.5
		edge.Transparency = if ware.mine then 0.8 elseif on then 0.05 else 0.5
		edge.Parent = line
		local view = icons:Make(line, ware.icon, { color = c.accent:Lerp(c.ink, 0.35) })
		view.Position = UDim2.fromOffset(4, 5)
		view.Size = UDim2.fromOffset(60, 60)
		local name = dock:Label(line, "title", ware.name, UDim2.new(1, -138, 0, 26), UDim2.fromOffset(70, 6), 21)
		name.TextXAlignment = Enum.TextXAlignment.Left
		local about = dock:Label(line, "soft", ware.about, UDim2.new(1, -138, 0, 32), UDim2.fromOffset(70, 33), 14)
		about.TextXAlignment = Enum.TextXAlignment.Left
		local cost = dock:Label(line, "title", if ware.mine then "taken" else tag(ware), UDim2.fromOffset(58, 40), UDim2.new(1, -67, 0.5, -20), if ware.mine then 17 else 27)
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
	local able = not ware.mine and (ware.robux or ware.price <= coins())
	local take: TextButton
	-- A muted green when it can be had. The rest of the window has no colour.
	take = dock:Action(body, if ware.mine then "Already yours" else `Take for {tag(ware)}`, true, function()
		if not ware.mine then
			buy(ware, take, window)
		end
	end, if able then c.panel:Lerp(Color3.fromRGB(104, 140, 92), 0.62) else nil)
	take.Name = "Take"
	take:SetAttribute("Act", if ware.mine then "press" else "none")
	take.Position = UDim2.new(0, 3, 1, -54)
	take.Size = UDim2.new(1, -11, 0, 50)
	local rim = Instance.new("UIStroke")
	rim.Name = "Line"
	rim.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	rim.Color = if able then Color3.fromRGB(196, 214, 170) else c.soft
	rim.Thickness = 1.5
	rim.Transparency = if able then 0.2 else 0.6
	rim.Parent = take
end

local layouts: { [string]: any } = { shelf = shelf, cards = cards, book = book, board = board }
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
		wide = true,
		awning = true,
		still = S.style.cfg.catalog ~= "cards",
		-- A short list gets a small board instead of an empty one.
		high = if S.style.cfg.catalog == "board" then 150 + math.max(2, math.ceil(count / 2)) * 78 else nil,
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
