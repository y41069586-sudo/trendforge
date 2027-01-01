--!strict
-- Draws the cards. Everything is measured here, so it fits a phone and a wall.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
type Card = { id: string, spec: any, frame: Frame, high: number, parts: { [string]: any }, order: number, age: number }
local cards: { [string]: Card } = {}
local gui: ScreenGui
local made = 0
local function view(): Vector2
	local camera = workspace.CurrentCamera
	return if camera then camera.ViewportSize else Vector2.new(1280, 720)
end
local function low(): boolean
	return view().Y < 500
end
local function tint(hex: string?): Color3?
	return if hex and hex ~= "" then Color3.fromHex(hex) else nil
end
-- One under the other at their place. What no longer fits waits behind the newest
-- and comes back as soon as there is room. What somebody opened for themselves or was
-- asked alone is not pushed away by what everybody gets.
local function arrange()
	local size, small = view(), low()
	for _, place in { "top", "middle", "bottom" } do
		local list: { any } = {}
		local all = 0
		for _, card in cards do
			if card.spec.place == place then
				table.insert(list, card)
				all += card.high + 8
			end
		end
		table.sort(list, function(a: any, b: any): boolean
			if (a.spec.common == true) ~= (b.spec.common == true) then
				return b.spec.common == true
			end
			return a.age > b.age
		end)
		local room = size.Y - (if small then 34 + 8 else 84 + 104)
		for i = #list, 2, -1 do
			if all <= room then
				break
			end
			all -= list[i].high + 8
			list[i].frame.Visible = false
			table.remove(list, i)
		end
		table.sort(list, function(a: any, b: any): boolean
			return a.order < b.order
		end)
		local y = if place == "top" then (if small then 34 else 84) elseif place == "middle" then math.max(if small then 34 else 84, (size.Y - all) / 2) else size.Y - all - (if small then 74 else 104)
		for _, card in list do
			card.frame.Visible = true
			card.frame.Position = UDim2.new(0.5, 0, 0, y)
			y += card.high + 8
		end
	end
end
local function answer(card: Card, key: string, node: any)
	S.net:Ask("card", { id = card.id, key = key }, function(ok)
		if node.Parent then
			S.style:Act(if ok then "good" else "deny", node)
			if not ok then
				S.style:Shake(node)
			end
		end
	end)
end
local function fill(card: Card)
	local spec, parts = card.spec, card.parts
	if parts.title then
		parts.title.Text = S.style:Words(spec.title)
	end
	if parts.about then
		parts.about.Text = spec.about
	end
	for i, side in spec.sides or {} do
		parts["side" .. i].Text = `{side.name}  {side.score}`
		parts["plate" .. i].BackgroundColor3 = tint(side.color) or S.style:Tile(i)
	end
	for i, row in spec.rows or {} do
		parts["row" .. i].Text = row.text
		parts["value" .. i].Text = tostring(row.value or "")
		parts["line" .. i].BackgroundTransparency = if row.me then 0.7 else 1
	end
	for name, list in { choice = spec.choices or {}, cell = spec.cells or {} } :: { [string]: { any } } do
		for i, one in list do
			local b = parts[name .. i]
			b.Text = S.style:Words(one.text or "")
			b.Active = not one.off
			local tone = tint(one.color)
			if tone then
				b:SetAttribute("Tone", if one.off then tone:Lerp(Color3.new(0.35, 0.35, 0.35), 0.45) else tone)
			end
		end
	end
end
local function build(card: Card)
	local spec, style, dock = card.spec, S.style, S.dock
	local small = low()
	local size = view()
	local cells, choices, rows = spec.cells or {}, spec.choices or {}, spec.rows or {}
	local wide = math.min(if spec.place == "top" then (if small then 314 else 400) else (if small then 380 else 480), size.X - 24)
	local frame, parts = card.frame, card.parts
	local y, pad = if small then 5 else 9, if small then 8 else 14
	local room = wide - pad * 2
	if spec.title then
		local high = if small then 20 else 30
		parts.title = dock:Label(frame, "title", spec.title, UDim2.fromOffset(room - (if spec.till then 58 else 0) - (if spec.close then 40 else 0), high), UDim2.fromOffset(pad, y), if small then 17 else 24)
		parts.title.Name = "Title"
		y += high + 2
	end
	if spec.till then
		parts.clock = dock:Label(frame, "value", "", UDim2.fromOffset(54, if small then 20 else 28), UDim2.new(1, -pad - 54 - (if spec.close then 40 else 0), 0, if small then 5 else 9), if small then 16 else 21)
		parts.clock.Name = "Clock"
		if not spec.title then
			y += if small then 20 else 28
		end
	end
	if spec.close then
		-- Nothing below the title reaches under the button that closes it.
		y = math.max(y, if small then 32 else 38)
	end
	if spec.about then
		local text = if small then 14 else 18
		local high = math.min(6, S.rules.lines(spec.about, text, room)) * (text + 5) + 2
		parts.about = dock:Label(frame, "body", spec.about, UDim2.fromOffset(room, high), UDim2.fromOffset(pad, y), text)
		parts.about.Name = "About"
		y += high + 4
	end
	local sides = spec.sides or {}
	if #sides > 0 then
		local high, gap = if small then 24 else 34, 6
		local each, w = S.rules.wrap(#sides, room, if small then 90 else 110, gap)
		for i in sides do
			local plate = Instance.new("Frame")
			plate.Name = "Side" .. i
			plate.BorderSizePixel = 0
			plate.Size = UDim2.fromOffset(w, high)
			plate.Position = UDim2.fromOffset(pad + (i - 1) % each * (w + gap), y + (i - 1) // each * (high + gap))
			plate.BackgroundColor3 = tint(sides[i].color) or style:Tile(i)
			style:Round(plate, 2)
			plate.Parent = frame
			parts["plate" .. i] = plate
			parts["side" .. i] = dock:Print(plate, plate.BackgroundColor3, "title", "", UDim2.new(1, -8, 1, -2), UDim2.fromOffset(4, 1), if small then 15 else 20)
		end
		y += math.ceil(#sides / each) * (high + gap)
	end
	if #rows > 0 then
		local high = if small then 20 else 28
		for i in rows do
			local line = Instance.new("Frame")
			line.Name = "Row" .. i
			line.BorderSizePixel = 0
			line.BackgroundColor3 = style.colors.accent
			line.BackgroundTransparency = 1
			line.Size, line.Position = UDim2.fromOffset(room, high), UDim2.fromOffset(pad, y)
			style:Round(line, 4)
			line.Parent = frame
			parts["line" .. i] = line
			parts["row" .. i] = dock:Label(line, "body", "", UDim2.new(1, -96, 1, 0), UDim2.fromOffset(6, 0), if small then 14 else 19)
			parts["row" .. i].TextXAlignment = Enum.TextXAlignment.Left
			parts["value" .. i] = dock:Label(line, "value", "", UDim2.fromOffset(84, high), UDim2.new(1, -90, 0, 0), if small then 14 else 19)
			parts["value" .. i].TextXAlignment = Enum.TextXAlignment.Right
			y += high + 1
		end
		y += 4
	end
	local function button(name: string, one: any, at: Vector2, extent: Vector2): TextButton
		local b = Instance.new("TextButton")
		b.Name = name
		b.Text = ""
		b.TextSize = if small then 14 else 19
		b.Size, b.Position = UDim2.fromOffset(extent.X, extent.Y), UDim2.fromOffset(at.X, at.Y)
		style:Button(b, false, tint(one.color))
		if one.icon then
			local face: any = (b :: any):FindFirstChild("Face") or b
			local side = math.min(extent.X, extent.Y) - 8
			local picture = S.icons:Make(face, one.icon, {})
			picture.Size = UDim2.fromOffset(side, side)
			picture.Position = if one.text and one.text ~= "" then UDim2.new(0, 3, 0.5, -side / 2) else UDim2.new(0.5, -side / 2, 0.5, -side / 2)
			if one.text and one.text ~= "" then
				b:SetAttribute("Inset", side)
			end
		end
		b.Activated:Connect(function()
			answer(card, one.key, b)
		end)
		b.Parent = frame
		return b
	end
	if #cells > 0 then
		local columns = spec.columns or math.ceil(math.sqrt(#cells))
		local lines = math.ceil(#cells / columns)
		local gap = 4
		local most = (size.Y - (if small then 120 else 260) - (if #choices > 0 then (if small then 40 else 56) else 0) - y) / lines - gap
		local side = math.floor(math.clamp(math.min(room / columns - gap, most), 20, 64))
		local left = pad + (room - columns * (side + gap) + gap) / 2
		for i, one in cells do
			parts["cell" .. i] = button("Cell" .. i, one, Vector2.new(left + (i - 1) % columns * (side + gap), y + (i - 1) // columns * (side + gap)), Vector2.new(side, side))
		end
		y += lines * (side + gap) + 4
	end
	if #choices > 0 then
		local high, gap = if small then 34 else 46, 8
		local longest = 3
		for _, one in choices do
			longest = math.max(longest, utf8.len(one.text or "") or 3)
		end
		local each, w = S.rules.wrap(#choices, room, math.clamp(longest * (if small then 8 else 11) + 20 + (if choices[1].icon then high else 0), if small then 44 else 56, room), gap)
		for i, one in choices do
			parts["choice" .. i] = button("Choice" .. i, one, Vector2.new(pad + (i - 1) % each * (w + gap), y + (i - 1) // each * (high + gap)), Vector2.new(w, high))
		end
		y += math.ceil(#choices / each) * (high + gap)
	end
	if spec.field then
		local high = if small then 34 else 44
		local box = Instance.new("TextBox")
		box.Name = "Field"
		box.ClearTextOnFocus = false
		box.Text = ""
		box.PlaceholderText = spec.field
		box.TextSize = if small then 15 else 19
		box.Size, box.Position = UDim2.fromOffset(room, high), UDim2.fromOffset(pad, y)
		style:Field(box)
		box.FocusLost:Connect(function(enter: boolean)
			if enter and box.Text ~= "" then
				answer(card, string.sub(box.Text, 1, 80), box)
				box.Text = ""
				box:CaptureFocus()
			end
		end)
		box.Parent = frame
		parts.field = box
		y += high + 6
	end
	if spec.close then
		local b = Instance.new("TextButton")
		b.Name = "Close"
		b.Text = "X"
		b.TextSize = 16
		b.Size, b.Position = UDim2.fromOffset(34, if small then 26 else 32), UDim2.new(1, -40, 0, 4)
		style:Button(b)
		b.Activated:Connect(function()
			answer(card, "close", b)
		end)
		b.Parent = frame
	end
	card.high = y + (if small then 3 else 8)
	frame.Size = UDim2.fromOffset(wide, card.high)
	fill(card)
end
local function drop(id: string)
	local card = cards[id]
	if card then
		cards[id] = nil
		card.frame:Destroy()
		arrange()
	end
end
--- A card only this device shows, same fields as on the server.
function S:Show(id: string, spec: any)
	local old = cards[id]
	if old and S.rules.same(old.spec, spec) then
		old.spec = spec
		fill(old)
		return
	end
	local was: any = if old then old.parts.field else nil
	local typed: string = if was then was.Text else ""
	if old then
		old.frame:Destroy()
	end
	made += 1
	local frame = Instance.new("Frame")
	frame.Name = "Card_" .. id
	frame.AnchorPoint = Vector2.new(0.5, 0)
	S.style:Panel(frame, "main")
	local card: Card = { id = id, spec = spec, frame = frame, high = 0, parts = {}, order = spec.order or (if old then old.order else made), age = if old then old.age else made }
	cards[id] = card
	build(card)
	local box: any = card.parts.field
	if box then
		box.Text = typed
	end
	frame.Parent = gui
	arrange()
	if not old then
		S.style:Pop(frame, 0.85)
		if spec.place ~= "top" then
			S.style:Act("open", frame)
		end
	end
end
function S:Hide(id: string)
	drop(id)
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.rules = ctx.shared["ui/card"]
	S.clock = ctx.shared["core/kit"].clock
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.dock = ctx.systems["ui/dock"]
	local new = Instance.new("ScreenGui")
	new.Name = "Panels"
	new.ResetOnSpawn = false
	new.DisplayOrder = 30
	new.Parent = player:WaitForChild("PlayerGui")
	gui = new
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "card" then
			if d.spec then
				S:Show(d.id, d.spec)
			else
				drop(d.id)
			end
		end
	end)
end
function S:Start()
	S.net:Request("cards", {})
	local camera = workspace.CurrentCamera
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(function()
			for id, card in table.clone(cards) do
				card.spec = table.clone(card.spec)
				local spec = card.spec
				card.spec = { place = "none" }
				S:Show(id, spec)
			end
		end)
	end
	while true do
		task.wait(0.2)
		for _, card in cards do
			if card.parts.clock then
				local left = card.spec.till - workspace:GetServerTimeNow()
				card.parts.clock.Text = S.clock(left)
				card.parts.clock.TextColor3 = if left < 10 then S.style.colors.warn or S.style.colors.accent else S.style.colors.ink
			end
		end
	end
end
return S
