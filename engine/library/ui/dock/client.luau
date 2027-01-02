--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local windows: { any } = {}
local open: any = nil
local gui: ScreenGui
local size = 50

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rooms = ctx.world and ctx.world.rooms or {}
	S.style = ctx.systems["ui/style"]
	S.touch = ctx.systems["world/touch"]
	S.icons = ctx.systems["ui/icon"]
	S.rules = ctx.shared["ui/dock"]
	S.windows = windows
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	-- Opened(id) lets sounds and other systems follow along.
	S.Opened = Instance.new("BindableEvent")
	gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Dock"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 8
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	size = math.floor(56 * math.max(1, S.style.size))
end
local function stroke(node: Instance, color: Color3, thickness: number, clear: number?)
	local line = Instance.new("UIStroke")
	line.Name = "Line"
	line.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	line.Color = color
	line.Thickness = thickness
	line.Transparency = clear or 0
	line.Parent = node
end
function S:Card(parent: Instance, extent: UDim2, tone: Color3?): Frame
	local f = Instance.new("Frame")
	f.Size = extent
	f.BorderSizePixel = 0
	local c = S.style.colors
	f.BackgroundColor3 = tone or c.panel:Lerp(c.ink, 0.1)
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, math.min(12, S.style.cfg.corner))
	corner.Parent = f
	f.Parent = parent
	return f
end
-- A card in the manner of the game: a colour of its own, paper, dark glass or
-- only a thin line. Returns the colour its text lies on.
function S:Slab(parent: Instance, extent: UDim2, n: number, tone: Color3?): (Frame, Color3)
	local style = S.style
	local cfg, c = style.cfg, style.colors
	local color: Color3 = tone or style:Tile(n)
	local f = S:Card(parent, extent, color)
	if cfg.frame == "bare" then
		f.BackgroundTransparency = 1
		stroke(f, c.ink, 1, 0.72)
		return f, c.panel
	end
	if cfg.frame == "brackets" then
		f.BackgroundTransparency = 0.35
		stroke(f, c.accent, 1, 0.55)
	elseif cfg.frame == "sheet" then
		stroke(f, c.edge, 1, 0.35)
	elseif cfg.outline > 0 and cfg.variety > 0.6 then
		stroke(f, c.edge, math.max(2, cfg.outline - 1))
	end
	if cfg.frame ~= "brackets" then
		style:Raise(f, color)
	end
	return f, color
end
function S:Label(parent: Instance, role: string, text: string, extent: UDim2, at: UDim2, max: number): TextLabel
	local l = Instance.new("TextLabel")
	l.Size = extent
	l.Position = at
	l.BackgroundTransparency = 1
	l.TextScaled = true
	l.TextWrapped = true
	S.style:Text(l, role)
	l.Text = text
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = max
	cap.Parent = l
	l.Parent = parent
	return l
end
-- Text on a coloured card, light or dark by what can be read.
function S:Print(parent: Instance, color: Color3, role: string, text: string, extent: UDim2, at: UDim2, max: number): TextLabel
	local l = S:Label(parent, role, text, extent, at, max)
	l.TextXAlignment = Enum.TextXAlignment.Left
	if S.style.cfg.variety > 0 then
		S.style:Over(l, color, role)
	end
	if role == "soft" and S.style.cfg.lettering > 1 then
		-- Small letters drown in a thick outline.
		local line = l:FindFirstChild("Letters")
		if line and line:IsA("UIStroke") then
			line.Thickness = 1
		end
	end
	return l
end
function S:Action(parent: Instance, text: string, main: boolean, fn: () -> (), tone: Color3?): TextButton
	local b = Instance.new("TextButton")
	b.Text = text
	b.TextScaled = true
	b.Size = UDim2.new(1, 0, 0, 36)
	S.style:Button(b, main, tone)
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = 20
	cap.Parent = b
	b.Activated:Connect(function()
		fn()
	end)
	b.Parent = parent
	return b
end
function S:List(body: Instance, gap: number?)
	local list = Instance.new("UIListLayout")
	list.Padding = UDim.new(0, gap or 8)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = body
	local pad = Instance.new("UIPadding")
	pad.PaddingTop = UDim.new(0, 4)
	pad.PaddingBottom = UDim.new(0, 8)
	pad.PaddingLeft = UDim.new(0, 4)
	pad.Parent = body
end
-- One line of a list: picture, name, a few words and room for a button.
function S:Row(body: Instance, row: any): (Frame, Color3)
	local f, color = S:Slab(body, UDim2.new(1, -14, 0, 62), row.order, row.tone)
	f.LayoutOrder = row.order
	local left, side = 14, row.side or 146
	if row.icon then
		local view = S.icons:Make(f, row.icon, { color = row.color })
		view.Size = UDim2.fromOffset(56, 56)
		view.Position = UDim2.fromOffset(5, 3)
		left = 68
	end
	local title = S:Print(f, color, "title", row.title, UDim2.new(1, -left - side, 0, 27), UDim2.fromOffset(left, 6), 19)
	title.Name = "Title"
	local about = S:Print(f, color, "soft", row.about, UDim2.new(1, -left - side, 0, 20), UDim2.fromOffset(left, 34), 15)
	about.Name = "About"
	return f, color
end
function S:Side(node: GuiObject, wide: number, high: number)
	node.AnchorPoint = Vector2.new(1, 0.5)
	node.Position = UDim2.new(1, -10, 0.5, 0)
	node.Size = UDim2.fromOffset(wide, high)
end
function S:Act(row: Frame, text: string, main: boolean, fn: () -> ()): TextButton
	local button = S:Action(row, text, main, fn)
	S:Side(button, 126, 40)
	return button
end
-- Little coins jump out of the thing that was just bought.
function S:Coins(from: GuiObject)
	local style = S.style
	if style.cfg.motion < 0.45 or style:Still() then
		return
	end
	for i = 1, 7 do
		local coin = S.icons:Make(from, "coin")
		coin.Name = "Coin"
		coin.ZIndex = 9
		coin.AnchorPoint = Vector2.new(0.5, 0.5)
		coin.Size = UDim2.fromOffset(24, 24)
		coin.Position = UDim2.fromScale(0.5, 0.5)
		task.spawn(function()
			local aim = (i - 4) * 26
			for step = 1, 18 do
				local t = step / 18
				coin.Position = UDim2.new(0.5, aim * t, 0.5, -96 * t + 150 * t * t)
				coin.Rotation = aim * 4 * t
				task.wait(1 / 40)
			end
			coin:Destroy()
		end)
	end
end

local function cross(frame: Frame, w: any): TextButton
	local cfg = S.style.cfg
	local words = cfg.frame == "bare" or cfg.frame == "brackets"
	local red = Color3.fromRGB(226, 52, 62)
	local tone: Color3? = if words
		then nil
		elseif cfg.frame == "sheet" then Color3.fromRGB(142, 34, 34)
		elseif cfg.frame == "plain" then nil
		else red
	local close = S:Action(frame, if words then "Close" else "X", false, function()
		w:Close()
	end, tone)
	close.Name = "Close"
	close.Modal = true
	close:SetAttribute("Act", "back")
	close.ZIndex = 6
	close.AnchorPoint = Vector2.new(1, 0)
	if cfg.frame == "tag" then
		-- Hangs over the corner, large enough for a thumb.
		close.Position = UDim2.new(1, 14, 0, -16)
		close.Size = UDim2.fromOffset(48, 48)
		close.Rotation = 4
	else
		close.Position = UDim2.new(1, -10, 0, 9)
		close.Size = UDim2.fromOffset(if words then 84 else 44, 40)
	end
	return close
end
local function line(parent: Instance, at: UDim2, extent: UDim2, color: Color3, clear: number)
	local f = Instance.new("Frame")
	f.Name = "Rule"
	f.Position = at
	f.Size = extent
	f.BorderSizePixel = 0
	f.BackgroundColor3 = color
	f.BackgroundTransparency = clear
	f.Parent = parent
end
local function heading(frame: Frame, w: any): TextLabel
	local style = S.style
	local cfg, c = style.cfg, style.colors
	local kind: string = cfg.frame
	local text = style:Words(w.title or w.label)
	local wallet = if w.wallet then 128 else 0
	if kind == "tag" then
		-- A plate over the corner, with the picture reaching out of it.
		local wide = 96 + math.max(4, #text) * 15
		local plate = Instance.new("Frame")
		plate.Name = "Plate"
		plate.Position = UDim2.fromOffset(-10, -22)
		plate.Size = UDim2.fromOffset(wide, 48)
		plate.Rotation = -2
		plate.ZIndex = 6
		style:Panel(plate, "main")
		style:Raise(plate, c.accent)
		plate.Parent = frame
		local view = S.icons:Make(plate, w.icon)
		view.Size = UDim2.fromOffset(64, 64)
		view.Position = UDim2.fromOffset(2, -12)
		local title = S:Label(plate, "title", text, UDim2.new(1, -80, 1, -10), UDim2.fromOffset(68, 5), 28)
		style:Over(title, c.accent)
		title.TextXAlignment = Enum.TextXAlignment.Left
		return title
	end
	if kind == "bar" then
		local bar = Instance.new("Frame")
		bar.Name = "Bar"
		bar.Size = UDim2.new(1, 0, 0, 56)
		bar.BorderSizePixel = 0
		style:Round(bar)
		style:Raise(bar, c.panel:Lerp(c.accent, 0.42))
		bar.Parent = frame
		line(frame, UDim2.fromOffset(0, 54), UDim2.new(1, 0, 0, 3), c.accent, 0)
	elseif kind == "sheet" then
		-- Paper with an ink frame inside its edge.
		local inner = Instance.new("Frame")
		inner.Name = "Inner"
		inner.Position = UDim2.fromOffset(6, 6)
		inner.Size = UDim2.new(1, -12, 1, -12)
		inner.BackgroundTransparency = 1
		stroke(inner, c.edge, 1, 0.3)
		inner.Parent = frame
		line(frame, UDim2.fromOffset(22, 57), UDim2.new(1, -44, 0, 1), c.edge, 0.2)
	elseif kind == "brackets" then
		for _, x in { 0, 1 } do
			for _, y in { 0, 1 } do
				line(frame, UDim2.new(x, -x * 24, y, -y * 3), UDim2.fromOffset(24, 3), c.accent, 0)
				line(frame, UDim2.new(x, -x * 3, y, -y * 24), UDim2.fromOffset(3, 24), c.accent, 0)
			end
		end
		line(frame, UDim2.fromOffset(18, 54), UDim2.new(1, -36, 0, 1), c.accent, 0.5)
	elseif kind == "bare" then
		line(frame, UDim2.fromOffset(18, 54), UDim2.new(1, -36, 0, 1), c.ink, 0.6)
	end
	local left = 20
	if kind == "bar" or kind == "plain" then
		local view = S.icons:Make(frame, w.icon)
		view.Size = UDim2.fromOffset(48, 48)
		view.Position = UDim2.fromOffset(10, 4)
		left = 62
	end
	local title = S:Label(frame, "title", text, UDim2.new(1, -left - 106 - wallet, 0, 38), UDim2.fromOffset(left, 9), if kind == "bare" then 24 else 26)
	title.TextXAlignment = Enum.TextXAlignment.Left
	if kind == "bar" then
		style:Over(title, c.panel:Lerp(c.accent, 0.42))
	end
	return title
end
-- The coins of the player in the heading, always up to date.
local function purse(frame: Frame): RBXScriptConnection
	local style = S.style
	local cfg = style.cfg
	local tag = cfg.frame == "tag"
	local plate = Instance.new("Frame")
	plate.Name = "Purse"
	plate.AnchorPoint = Vector2.new(1, 0)
	plate.Position = if tag then UDim2.new(1, -46, 0, -14) else UDim2.new(1, if cfg.frame == "bare" or cfg.frame == "brackets" then -104 else -64, 0, 12)
	plate.Size = UDim2.fromOffset(118, 34)
	plate.ZIndex = 6
	if tag then
		style:Panel(plate, "main")
	else
		plate.BackgroundTransparency = 1
	end
	plate.Parent = frame
	local left = 8
	if cfg.frame ~= "bare" then
		local view = S.icons:Make(plate, "coin")
		view.Size = UDim2.fromOffset(34, 34)
		left = 36
	end
	local text = S:Label(plate, "value", "", UDim2.new(1, -left - 6, 1, -6), UDim2.fromOffset(left, 3), 21)
	text.Name = "Coins"
	text.TextXAlignment = if left == 8 then Enum.TextXAlignment.Right else Enum.TextXAlignment.Left
	if cfg.frame == "bar" then
		style:Over(text, style.colors.panel:Lerp(style.colors.accent, 0.42))
	end
	local function show()
		text.Text = S.short(tonumber(player:GetAttribute("Coins")) or 0)
	end
	show()
	return player:GetAttributeChangedSignal("Coins"):Connect(function()
		show()
		style:Pop(plate, 1.12)
	end)
end
-- The striped roof of a market stall across the window. Small tongues hang down.
local function awning(frame: Frame, high: boolean)
	local style = S.style
	local roof = Instance.new("Frame")
	roof.Name = "Awning"
	roof.Position = UDim2.fromOffset(0, if high then 0 else 56)
	roof.Size = UDim2.new(1, 0, 0, 30)
	roof.BackgroundTransparency = 1
	roof.Active = false
	roof.Parent = frame
	local count = 16
	for i = 0, count - 1 do
		local tone: Color3 = if i % 2 == 0 then style.colors.accent else Color3.fromRGB(250, 247, 240)
		local strip = Instance.new("Frame")
		strip.Name = "Strip" .. i
		strip.Position = UDim2.fromScale(i / count, 0)
		strip.Size = UDim2.new(1 / count, 0, 1, if i % 2 == 0 then 0 else -4)
		strip.BorderSizePixel = 0
		strip.Active = false
		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0, 9)
		corner.Parent = strip
		style:Raise(strip, tone, 1.2)
		strip.Parent = roof
	end
end
local function build(w: any): Frame
	local style = S.style
	local frame = Instance.new("Frame")
	frame.Name = "Window"
	frame.AnchorPoint = Vector2.new(0.5, 0.5)
	frame.Position = UDim2.fromScale(0.5, 0.52)
	frame.Size = UDim2.fromScale(0.8, 0.88)
	frame.ZIndex = 5
	style:Panel(frame, "main")
	-- In colourful games every window is recognised by its own colour.
	local ground: Color3 = style.colors.panel
	if style.cfg.variety > 0.6 and style.cfg.lettering > 0 and style.rules.light(ground.R, ground.G, ground.B) then
		local h = (w.color or style:Tile(w.order)):ToHSV()
		ground = Color3.fromHSV(h, 0.62, 0.42)
		frame.BackgroundColor3 = ground
	end
	if style.cfg.surface ~= "none" then
		if style.cfg.gloss > 0.4 then
			style:Raise(frame, ground, 0.7)
		end
		style:Skin(frame, Vector2.new(760, 520), 42)
	end
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(760, math.min(520, w.high or 520))
	limit.Parent = frame
	w.head = heading(frame, w)
	w.head.Name = "Title"
	cross(frame, w)
	if w.wallet and player:GetAttribute("Coins") ~= nil then
		w.link = purse(frame)
	end
	local top = S.rules.top[style.cfg.frame]
	if w.awning and (style.cfg.frame == "tag" or style.cfg.frame == "plain") then
		awning(frame, style.cfg.frame == "tag")
		top += if style.cfg.frame == "tag" then 8 else 22
	end
	local body: any
	if w.still then
		body = Instance.new("Frame")
	else
		body = Instance.new("ScrollingFrame")
		body.ScrollBarThickness = 6
		body.ScrollBarImageColor3 = if style.cfg.frame == "bare" then style.colors.soft else style.colors.accent
		body.AutomaticCanvasSize = Enum.AutomaticSize.Y
		body.CanvasSize = UDim2.new()
		body.ClipsDescendants = true
	end
	body.Name = "Body"
	body.Size = UDim2.new(1, -28, 1, -top - 12)
	body.Position = UDim2.fromOffset(14, top)
	body.BackgroundTransparency = 1
	body.BorderSizePixel = 0
	body.Parent = frame
	w.body = body
	frame.Parent = gui
	return frame
end
function S:Arrange()
	local camera = workspace.CurrentCamera
	local left = S.cfg.side == "left"
	local top = if left then 78 else 142
	local shown, wide = {}, {}
	for _, w in windows do
		if w.button then
			table.insert(shown, w)
			table.insert(wide, w.wide == true)
		end
	end
	-- Below the bar of Roblox, on phones beside its jump button.
	local high = (if camera then camera.ViewportSize.Y else 720) - 58
	for i, spot in S.rules.arrange(wide, high, top, size, 12, if high < 442 and not left then high - 94 else nil) do
		shown[i].button.Position = if left then UDim2.fromOffset(14 - spot.x, top + spot.y) else UDim2.new(1, spot.x - 14, 0, top + spot.y)
	end
end
function S:Start()
	local camera = workspace.CurrentCamera
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(function()
			S:Arrange()
		end)
	end
	-- Plates on the map open a window too: the shop at its counter.
	local map = workspace:WaitForChild("Map")
	for _, room in S.rooms do
		local id = room.area and room.area.opens
		local plate = id and map:WaitForChild(room.id):WaitForChild("Opens", 5)
		if plate and plate:IsA("BasePart") then
			local prompt = Instance.new("ProximityPrompt")
			for _, w in windows do
				if w.id == id then
					prompt.ActionText = w.label
				end
			end
			prompt.MaxActivationDistance = 11
			prompt.RequiresLineOfSight = false
			prompt.Triggered:Connect(function()
				for _, w in windows do
					if w.id == id then
						w:Open()
					end
				end
			end)
			S.touch:Plate(prompt, plate)
			prompt.Parent = plate
		end
	end
end
-- Values at the edge of the screen would only peek out behind a window.
-- Other interfaces that lie where windows open carry the attribute Under.
local covered: { ScreenGui }? = nil
local function cover(on: boolean)
	if on and not covered then
		local list = {}
		for _, node in player:WaitForChild("PlayerGui"):GetChildren() do
			if node:IsA("ScreenGui") and node.Enabled and (node.Name == "Status" or node:GetAttribute("Under")) then
				node.Enabled = false
				table.insert(list, node)
			end
		end
		covered = list
	elseif not on and covered then
		for _, node in covered do
			node.Enabled = true
		end
		covered = nil
	end
end
function S:Window(options: any): any
	local w = options
	w.Close = function()
		if open == w then
			open = nil
			cover(false)
		end
		if w.link then
			w.link:Disconnect()
			w.link = nil
		end
		if w.frame then
			w.frame:Destroy()
			w.frame = nil
		end
	end
	w.Refresh = function()
		if w.frame then
			local at = if w.still then nil else w.body.CanvasPosition
			w.body:ClearAllChildren()
			w.fill(w.body, w)
			if at then
				w.body.CanvasPosition = at
			end
		end
	end
	w.Open = function()
		if open and open ~= w then
			open:Close()
		end
		if not w.frame then
			w.frame = build(w)
			w.fill(w.body, w)
			S.style:Pop(w.frame, 0.9)
			S.style:Act("open", w.frame)
		else
			-- Used again at another place: it answers, and shows that one.
			w.Refresh()
			S.style:Act("open", w.frame)
		end
		open = w
		cover(true)
		S.Opened:Fire(w.id)
	end
	w.Badge = function(_, text: string?)
		if w.badge then
			if text and w.badge.Text ~= text and w.badge.Text == "" then
				S.icons:Wiggle(w.picture)
			end
			w.badge.Visible = text ~= nil
			w.badge.Text = text or ""
		end
	end
	table.insert(windows, w)
	table.sort(windows, function(a: any, b: any)
		return a.order < b.order
	end)
	-- Silent games keep the view clear and list their windows in the menu.
	if S.style.presence == "quiet" or S.style.presence == "none" then
		return w
	end
	local style = S.style
	local button = Instance.new("TextButton")
	button.Name = w.id
	button.AnchorPoint = Vector2.new(if S.cfg.side == "left" then 0 else 1, 0)
	local wide = w.wide and style.cfg.variety > 0.6
	w.wide = wide
	button.Size = UDim2.fromOffset(if wide then size * 2 + 12 else size, size)
	button.Text = ""
	-- Pressing plays the sound of the window instead.
	button:SetAttribute("Act", "none")
	local tone: Color3 = w.color or style:Tile(w.order)
	style:Button(button, false, if style.cfg.variety > 0 then tone else nil)
	if wide then
		local face = (button :: any).Face
		style:Skin(face, Vector2.new(size * 2 + 12, size - style.cfg.depth), 19)
		style:Rays(face, UDim2.fromScale(0.27, 0.5), size * 1.7)
	end
	-- The picture reaches over the upper edge.
	local big = math.floor(size * (if style.cfg.variety > 0.6 then 1.02 else 0.8))
	local view = S.icons:Make(button, w.icon)
	view.AnchorPoint = Vector2.new(0.5, 1)
	view.Position = if wide then UDim2.new(0.27, 0, 1, -4) else UDim2.new(0.5, 0, 1, -math.floor(size * 0.2))
	view.Size = if wide then UDim2.fromOffset(size * 1.2, size * 1.2) else UDim2.fromOffset(big, big)
	view.ZIndex = 2
	w.picture = view
	local name = if wide
		then S:Label(button, "title", w.label, UDim2.new(0.56, 0, 0, 30), UDim2.new(0.43, 0, 0.5, -18), 24)
		else S:Label(button, "body", w.label, UDim2.new(1, 2, 0, 16), UDim2.new(0, -1, 1, -19), 14)
	name.Name = "Name"
	name.ZIndex = 4
	if style.cfg.variety > 0 then
		style:Over(name, tone)
	end
	button.MouseEnter:Connect(function()
		S.icons:Wiggle(view)
	end)
	local badge = Instance.new("TextLabel")
	badge.Name = "Badge"
	badge.AnchorPoint = Vector2.new(0.5, 0.5)
	badge.Position = UDim2.fromOffset(5, 4)
	badge.Size = UDim2.fromOffset(24, 20)
	badge.AutomaticSize = Enum.AutomaticSize.X
	badge.BackgroundColor3 = Color3.fromRGB(226, 42, 54)
	badge.TextColor3 = Color3.new(1, 1, 1)
	badge.Font = Enum.Font.GothamBold
	badge.TextSize = 13
	badge.Text = ""
	badge.Visible = false
	badge.ZIndex = 5
	local round = Instance.new("UICorner")
	round.CornerRadius = UDim.new(0, math.min(10, style.cfg.corner))
	round.Parent = badge
	stroke(badge, Color3.new(1, 1, 1), 2)
	badge.Parent = button
	w.badge = badge
	button.Activated:Connect(function()
		if open == w then
			w:Close()
			style:Act("back", button)
		else
			w:Open()
		end
	end)
	button.Parent = gui
	w.button = button
	S:Arrange()
	return w
end
return S
