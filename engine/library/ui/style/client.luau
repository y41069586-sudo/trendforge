--!strict
-- Every interface asks here how it looks, so a game has one face.
local TweenService = game:GetService("TweenService")
local GuiService = game:GetService("GuiService")
local S = {} :: any
local fonts: { [string]: Enum.Font } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/style"]
	S.presence = cfg.presence
	S.size = S.rules.size(cfg.presence)
	S.paint = ctx.systems["ui/paint"]
	S.colors = {}
	S.Acted = Instance.new("BindableEvent")
	for _, key in { "panel", "ink", "soft", "accent", "second", "edge" } do
		S.colors[key] = Color3.fromHex(cfg[key])
	end
	fonts.title = (Enum.Font :: any)[cfg.title]
	fonts.body = (Enum.Font :: any)[cfg.body]
end
local function child(node: Instance, class: string, name: string?): any
	local found = if name then node:FindFirstChild(name) else node:FindFirstChildOfClass(class :: any)
	if not found then
		found = Instance.new(class :: any)
		if name then
			(found :: Instance).Name = name
		end
		(found :: Instance).Parent = node
	end
	return found
end
local function border(node: Instance, soft: number)
	if S.cfg.outline > 0 then
		local edge = child(node, "UIStroke", "Edge")
		edge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		edge.Color = S.colors.edge
		edge.Thickness = S.cfg.outline
		edge.Transparency = if S.cfg.outline == 1 then soft else 0
	end
end
-- Letters on a coloured button, dark or light by what is readable.
function S:On(color: Color3): Color3
	return if S.rules.light(color.R, color.G, color.B) then Color3.new(1, 1, 1) else Color3.fromRGB(14, 16, 20)
end
-- What everything is made of in this game. Nothing for plain ones, for lists and
-- padded nodes, there a picture would become one of the rows.
function S:Painted(): boolean
	return S.paint ~= nil and not S.paint.off and S.paint.rules.plates[S.cfg.material] ~= nil
end
local function look(color: Color3): any
	local function hue(c: Color3): { number }
		return { c.R, c.G, c.B }
	end
	return { panel = hue(color), ink = hue(S.colors.ink), accent = hue(S.colors.accent), second = hue(S.colors.second), edge = hue(S.colors.edge), corner = S.cfg.corner }
end
local function plated(frame: any)
	if not frame.Parent or frame.BackgroundTransparency >= 0.99 or frame:GetAttribute("Painted") then
		return
	end
	for _, c in frame:GetChildren() do
		if c:IsA("UIGridStyleLayout") or c:IsA("UIPadding") then
			return
		end
	end
	local shade = frame:FindFirstChildOfClass("UIGradient")
	local color: any = frame.BackgroundColor3
	if shade then
		local points = shade.Color.Keypoints
		color = points[math.ceil(#points / 2)].Value
	end
	local rules, kind = S.paint.rules, S.cfg.material
	local sheet = Instance.new("ImageLabel")
	sheet.Name = "Skin"
	sheet.BackgroundTransparency = 1
	sheet.BorderSizePixel = 0
	sheet.Active = false
	sheet.ZIndex = 0
	sheet.AnchorPoint = Vector2.new(0.5, 0.5)
	sheet.Position = UDim2.fromScale(0.5, 0.5)
	sheet.ScaleType = Enum.ScaleType.Slice
	sheet.SliceCenter = Rect.new(rules.slice, rules.slice, rules.side - rules.slice, rules.side - rules.slice)
	-- Small plates have small rivets and a narrow rim.
	local function fit()
		local least = math.min(frame.AbsoluteSize.X, frame.AbsoluteSize.Y)
		local k = math.clamp((if least > 0 then least else 88) / ((rules.slice - rules.room) * 2 + 8), 0.12, 0.5)
		sheet.SliceScale = k
		sheet.Size = UDim2.new(1, rules.room * 2 * k, 1, rules.room * 2 * k)
	end
	fit()
	frame:GetPropertyChangedSignal("AbsoluteSize"):Connect(fit)
	sheet.Parent = frame
	S.paint:Fill(sheet, `plate {kind} {color:ToHex()}`, function()
		return rules.plate(kind, look(color), S.paint.rest)
	end, function(ok)
		if not ok then
			sheet:Destroy()
			return
		end
		frame:SetAttribute("Painted", true)
		frame.BackgroundTransparency = 1
		if shade then
			shade.Enabled = false
		end
		local edge = frame:FindFirstChild("Edge")
		if edge and edge:IsA("UIStroke") then
			edge.Transparency = 1
		end
	end)
end
-- A round sign that is painted: a flag, a drop, a flame, see ui/paint.
function S:Badge(parent: Instance, sign: string, color: Color3, share: number?): ImageLabel
	local l = S.paint:Label(parent, "Badge")
	local part = math.floor(math.clamp(share or 1, 0, 1) * 12 + 0.5) / 12
	S.paint:Fill(l, `badge {sign} {color:ToHex()} {part}`, function()
		return S.paint.rules.badge(96, sign, part, { color.R, color.G, color.B }, S.paint.rest)
	end)
	return l
end
function S:Panel(frame: any, role: string?)
	local cfg = S.cfg
	frame.BackgroundColor3 = S.colors.panel
	frame.BackgroundTransparency = if role == "main" then math.min(0.08, 1 - cfg.solid) else 1 - cfg.solid
	frame.BorderSizePixel = 0
	child(frame, "UICorner").CornerRadius = UDim.new(0, cfg.corner)
	border(frame, 0.6)
	if S:Painted() and frame:IsA("Frame") then
		-- Whoever builds it may still give it another colour first.
		task.defer(plated, frame)
	end
end
function S:Text(label: any, role: string?)
	-- Words of a board that hangs in the air stand before walls and sky.
	if role ~= "loose" and label.Parent and label.Parent:IsA("BillboardGui") and label.BackgroundTransparency == 1 then
		return S:Loose(label, role)
	end
	label.Font = if role == "title" or role == "value" then fonts.title else fonts.body
	label.TextColor3 = if role == "soft" then S.colors.soft else S.colors.ink
	-- Clear plates need a shadow behind the letters.
	if S.cfg.lettering > 0 then
		local line = child(label, "UIStroke", "Letters")
		line.Color = S.colors.edge
		local function fit()
			local c, own = label.TextColor3, line.Color
			local edge = { own.R, own.G, own.B }
			line.Thickness = if S.rules.outlined({ c.R, c.G, c.B }, edge) then S.cfg.lettering else 0
		end
		fit()
		-- Whoever colours the words later gets the outline that goes with it.
		if not label:GetAttribute("Lettered") then
			label:SetAttribute("Lettered", true)
			label:GetPropertyChangedSignal("TextColor3"):Connect(fit)
		end
	elseif S.cfg.solid < 0.5 then
		label.TextStrokeTransparency = 0.6
	end
end
-- Text without a plate, straight over the world.
function S:Loose(label: any, role: string?)
	S:Text(label, "loose")
	label.Font = if role == "title" or role == "value" then fonts.title else fonts.body
	-- Outlined words over the world are bright whatever colour the windows have.
	if S.cfg.lettering > 0 or not S.rules.light(S.colors.panel.R, S.colors.panel.G, S.colors.panel.B) then
		label.TextColor3 = Color3.fromRGB(250, 247, 240)
	end
	local line = label:FindFirstChild("Letters")
	if line then
		-- A pale edge that suits dark words on paper leaves bright ones without any.
		local e, c = line.Color, label.TextColor3
		if not S.rules.outlined({ c.R, c.G, c.B }, { e.R, e.G, e.B }) then
			line.Color = Color3.fromRGB(20, 24, 31)
			line.Thickness = S.cfg.lettering
		end
	end
	if S.cfg.lettering == 0 then
		label.TextStrokeColor3 = Color3.fromRGB(10, 12, 16)
		label.TextStrokeTransparency = 0.35
	end
end
-- Tells sounds and other systems what the interface does: hover, press, open,
-- back, buy, deny.
function S:Act(kind: string, node: Instance?)
	S.Acted:Fire(kind, node)
end
function S:Still(): boolean
	return GuiService.ReducedMotionEnabled
end
local black, white = Color3.new(0, 0, 0), Color3.new(1, 1, 1)
-- The colour of the n-th card in a row of cards.
function S:Tile(n: number): Color3
	local base = S.colors.panel:Lerp(S.colors.ink, 0.1)
	if S.cfg.variety == 0 then
		return base
	end
	local start = S.colors.second:ToHSV()
	local own = Color3.fromHSV(S.rules.hue(n, start), 0.74, 0.9)
	return base:Lerp(own, S.cfg.variety)
end
-- Text on a coloured surface. Outlined letters stay white, plain ones turn dark
-- on bright ground.
function S:Over(label: any, color: Color3, role: string?)
	local ink = if S.cfg.lettering > 0 then white else S:On(color)
	label.TextColor3 = if role == "soft" then ink:Lerp(color, if S.cfg.lettering > 0 then 0.06 else 0.12) else ink
end
-- Light from above. The middle keeps the colour, so text stays readable.
function S:Raise(frame: any, color: Color3, amount: number?)
	local gloss = S.cfg.gloss * (amount or 1)
	frame.BackgroundColor3 = white
	local shade = child(frame, "UIGradient")
	shade.Rotation = 90
	shade.Color = ColorSequence.new({
		ColorSequenceKeypoint.new(0, color:Lerp(white, 0.3 * gloss)),
		ColorSequenceKeypoint.new(0.5, color),
		ColorSequenceKeypoint.new(1, color:Lerp(black, 0.18 * gloss)),
	})
	if gloss == 0 then
		shade:Destroy()
		frame.BackgroundColor3 = color
	end
end
-- Toy bricks, stripes, boards or a screen: the relief of all larger surfaces.
function S:Skin(node: any, size: Vector2, gap: number?, strength: number?)
	local kind: string = S.cfg.surface
	-- Real material has a relief of its own, only toys keep their studs.
	if kind == "none" or S:Painted() and S.cfg.material ~= "toy" then
		return
	end
	local skin = Instance.new("Frame")
	skin.Name = "Skin"
	skin.Size = UDim2.fromScale(1, 1)
	skin.BackgroundTransparency = 1
	skin.ClipsDescendants = true
	skin.Active = false
	local amount = strength or 1
	local own: any = S
	local bright = own.rules.light(own.colors.panel.R, own.colors.panel.G, own.colors.panel.B)
	for _, spot in own.rules.relief(kind, size.X, size.Y, gap or 40) do
		local bump = Instance.new("Frame")
		bump.Name = "Bump"
		bump.AnchorPoint = Vector2.new(0.5, 0.5)
		bump.Position = UDim2.fromOffset(spot[1], spot[2])
		bump.Size = UDim2.fromOffset(spot[3], spot[4])
		bump.Rotation = spot[5]
		bump.BorderSizePixel = 0
		bump.Active = false
		if kind == "studs" then
			-- Lit on the upper left, in shadow on the lower right.
			bump.BackgroundColor3 = white
			bump.BackgroundTransparency = 1 - 0.2 * amount
			local shade = Instance.new("UIGradient")
			shade.Rotation = 45
			shade.Color = ColorSequence.new(white, black)
			shade.Parent = bump
		elseif kind == "grid" then
			bump.BackgroundColor3 = own.colors.accent
			bump.BackgroundTransparency = 1 - 0.09 * amount
		elseif kind == "planks" then
			bump.BackgroundColor3 = black
			bump.BackgroundTransparency = 1 - 0.3 * amount
		else
			bump.BackgroundColor3 = if bright then white else own.colors.edge
			bump.BackgroundTransparency = 1 - 0.07 * amount
		end
		if kind == "studs" or kind == "dots" then
			local corner = Instance.new("UICorner")
			corner.CornerRadius = if kind == "dots" then UDim.new(0.5, 0) else UDim.new(0, math.max(2, spot[3] * 0.22))
			corner.Parent = bump
		end
		bump.Parent = skin
	end
	skin.Parent = node
end
-- A burst of light behind something worth looking at. Stays inside its size.
function S:Rays(node: any, at: UDim2, size: number, color: Color3?)
	if S.cfg.gloss < 0.3 then
		return
	end
	local burst = Instance.new("Frame")
	burst.Name = "Skin"
	burst.AnchorPoint = Vector2.new(0.5, 0.5)
	burst.Position = at
	burst.Size = UDim2.fromOffset(size, size)
	burst.BackgroundTransparency = 1
	burst.Active = false
	for i = 0, 5 do
		local ray = Instance.new("Frame")
		ray.Name = "Ray"
		ray.AnchorPoint = Vector2.new(0.5, 0.5)
		ray.Position = UDim2.fromScale(0.5, 0.5)
		ray.Size = UDim2.new(1, 0, 0, size * (if i % 2 == 0 then 0.13 else 0.07))
		ray.Rotation = i * 30 + 12
		ray.BorderSizePixel = 0
		ray.Active = false
		ray.BackgroundColor3 = color or white
		local fade = Instance.new("UIGradient")
		fade.Transparency = NumberSequence.new({
			NumberSequenceKeypoint.new(0, 1),
			NumberSequenceKeypoint.new(0.3, 1 - 0.45 * S.cfg.gloss),
			NumberSequenceKeypoint.new(0.7, 1 - 0.45 * S.cfg.gloss),
			NumberSequenceKeypoint.new(1, 1),
		})
		fade.Parent = ray
		ray.Parent = burst
	end
	burst.Parent = node
end
function S:Round(node: Instance, less: number?)
	child(node, "UICorner").CornerRadius = UDim.new(0, math.max(0, S.cfg.corner - (less or 0)))
end
-- A bright band that crosses the button once.
local function shine(face: Instance)
	local band = child(face, "Frame", "Shine")
	band.Size = UDim2.fromScale(1, 1)
	band.BackgroundColor3 = white
	band.BorderSizePixel = 0
	band.Visible = true
	S:Round(band)
	local light = child(band, "UIGradient")
	light.Rotation = 18
	light.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.42, 1),
		NumberSequenceKeypoint.new(0.5, 0.45),
		NumberSequenceKeypoint.new(0.58, 1),
		NumberSequenceKeypoint.new(1, 1),
	})
	light.Offset = Vector2.new(-1, 0)
	local sweep = TweenService:Create(light, TweenInfo.new(0.5, Enum.EasingStyle.Quad), { Offset = Vector2.new(1, 0) })
	sweep.Completed:Connect(function(state)
		if state == Enum.PlaybackState.Completed then
			band.Visible = false
		end
	end)
	sweep:Play()
end
-- Presses in, shines, grows or only brightens, as the mood wants. The words are
-- still set with button.Text.
function S:Button(button: any, main: boolean?, tone: Color3?)
	local cfg = S.cfg
	local color: Color3 = tone or if main then S.colors.accent else S.colors.panel:Lerp(S.colors.ink, 0.08)
	if cfg.frame == "bare" and main and not tone then
		-- Fear has no coloured buttons, the main one is only a little lighter.
		color = S.colors.panel:Lerp(S.colors.ink, 0.17)
	end
	local solid = main or tone ~= nil
	local flat = cfg.depth == 0
	local face: any = button
	local keycap: ImageLabel? = nil
	button:SetAttribute("Styled", true)
	button.AutoButtonColor = false
	button.BorderSizePixel = 0
	button.Font = if main then fonts.title else fonts.body
	S:Round(button)
	border(button, 0.5)
	if flat then
		button.BackgroundColor3 = color
		button.BackgroundTransparency = if solid then 0 else math.min(0.2, 1 - cfg.solid)
	else
		-- The button itself is the dark lower edge, its face lies on top.
		button.BackgroundColor3 = color:Lerp(black, 0.45)
		button.BackgroundTransparency = 0
		face = child(button, "Frame", "Face")
		face.Size = UDim2.new(1, 0, 1, -cfg.depth)
		face.BorderSizePixel = 0
		face.Active = false
		S:Round(face)
		S:Raise(face, color)
		if S:Painted() then
			local rules, kind = S.paint.rules, cfg.material
			local cap = S.paint:Label(face, "Skin")
			cap.ScaleType = Enum.ScaleType.Slice
			cap.SliceCenter = Rect.new(rules.keySlice, rules.keySlice, rules.keySide - rules.keySlice, rules.keySide - rules.keySlice)
			cap.SliceScale = 0.5
			cap.ImageColor3 = color:Lerp(white, 0.12)
			S.paint:Fill(cap, `key {kind}`, function()
				return rules.key(kind, cfg.corner, S.paint.rest)
			end, function(ok)
				if ok then
					keycap = cap
					face.BackgroundTransparency = 1
					cap.ImageColor3 = color:Lerp(white, 0.12)
				else
					cap:Destroy()
				end
			end)
		end
	end
	-- The words lie on the face and move with it. Inset leaves room for a picture.
	local label = child(button, "TextLabel", "Say")
	label.BackgroundTransparency = 1
	label.ZIndex = 3
	label.TextWrapped = true
	label.TextScaled = true
	S:Text(label, if main then "title" else "body")
	if solid or not flat then
		S:Over(label, color)
	end
	button.TextTransparency = 1
	local inset = 0
	local function say()
		label.Text = button.Text
		inset = tonumber(button:GetAttribute("Inset")) or 0
		label.Size = UDim2.new(1, -8 - inset * 1.4, 1, -cfg.depth - 2)
		label.Position = UDim2.fromOffset(4 + inset, 1)
		label.TextXAlignment = button.TextXAlignment
		local cap = button:FindFirstChildOfClass("UITextSizeConstraint")
		local own = child(label, "UITextSizeConstraint")
		own.MinTextSize = math.min(12, if cap then cap.MinTextSize else button.TextSize)
		own.MaxTextSize = if cap then cap.MaxTextSize else button.TextSize
	end
	say()
	task.defer(function()
		if button.Parent then
			say()
		end
	end)
	button:GetPropertyChangedSignal("Text"):Connect(say)
	-- A screen tells its size only after the first picture, the words grow with it.
	button:GetPropertyChangedSignal("TextSize"):Connect(say)
	-- Another colour later on, when something is out of reach or done.
	button:GetAttributeChangedSignal("Tone"):Connect(function()
		color = button:GetAttribute("Tone") or color
		if flat then
			button.BackgroundColor3 = color
		else
			button.BackgroundColor3 = color:Lerp(black, 0.45)
			S:Raise(face, color)
			if keycap then
				keycap.ImageColor3 = color:Lerp(white, 0.12)
			end
		end
		S:Over(label, color)
	end)
	local lively = cfg.motion > 0.2
	local over, down, pressed = false, false, -1
	local home = button.BackgroundTransparency
	local function pose(seconds: number, style: Enum.EasingStyle)
		if S:Still() then
			seconds = 0.01
		end
		local info = TweenInfo.new(seconds, style, Enum.EasingDirection.Out)
		if not flat then
			local sink = if down then S.rules.press(cfg.depth) else 0
			TweenService:Create(face, info, { Position = UDim2.fromOffset(0, sink) }):Play()
			TweenService:Create(label, info, { Position = UDim2.fromOffset(4 + inset, 1 + sink) }):Play()
		else
			-- Without depth the light answers instead of the shape.
			local lit = color:Lerp(S.colors.ink, if down then 0.35 elseif over then 0.14 else 0)
			TweenService:Create(button, info, {
				BackgroundColor3 = lit,
				BackgroundTransparency = if over or down then math.min(home, 0.15) else home,
			}):Play()
		end
		if lively then
			local grow = if down then 1 - 0.05 * cfg.motion elseif over then 1 + 0.07 * cfg.motion else 1
			TweenService:Create(child(button, "UIScale"), info, { Scale = grow }):Play()
		end
	end
	local function press()
		pressed = os.clock()
		S:Act(tostring(button:GetAttribute("Act") or "press"), button)
	end
	button.MouseEnter:Connect(function()
		over = true
		pose(0.12, Enum.EasingStyle.Quad)
		S:Act("hover", button)
		if cfg.gloss > 0.6 and not flat and solid and not S:Still() then
			shine(face)
		end
	end)
	button.MouseLeave:Connect(function()
		over, down = false, false
		pose(0.14, Enum.EasingStyle.Quad)
	end)
	button.MouseButton1Down:Connect(function()
		down = true
		pose(0.05, Enum.EasingStyle.Quad)
		press()
	end)
	button.MouseButton1Up:Connect(function()
		down = false
		pose(0.22, if lively then Enum.EasingStyle.Back else Enum.EasingStyle.Quad)
	end)
	-- A controller has no button down, so its press answers here.
	button.Activated:Connect(function()
		if os.clock() - pressed > 1 then
			press()
		end
		pressed = -1
	end)
end
-- Somewhere to type: sunk in instead of raised.
function S:Field(box: any)
	box.BackgroundColor3 = S.colors.panel:Lerp(if S.rules.light(S.colors.panel.R, S.colors.panel.G, S.colors.panel.B) then black else white, 0.35)
	box.BackgroundTransparency = 0
	box.BorderSizePixel = 0
	box.Font = fonts.body
	box.TextColor3 = S.colors.ink
	box.PlaceholderColor3 = S.colors.soft
	S:Round(box, 2)
	border(box, 0.6)
end
-- Something was refused: a shake, or nothing but the sound where all is still.
function S:Shake(node: GuiObject)
	if S.cfg.motion < 0.2 or S:Still() then
		return
	end
	local home = node.Position
	task.spawn(function()
		for step = 1, 6 do
			node.Position = home + UDim2.fromOffset(math.sin(step * 2.6) * 7 * (1 - step / 6), 0)
			task.wait(0.03)
		end
		node.Position = home
	end)
end
function S:Words(text: string): string
	return S.rules.words(text, S.cfg.caps)
end
function S:Scale(node: Instance, to: number)
	TweenService:Create(child(node, "UIScale"), TweenInfo.new(0.12), { Scale = to }):Play()
end
-- A swell when something changed. Silent games and reduced motion stay still.
function S:Pop(node: Instance, amount: number)
	local from = if GuiService.ReducedMotionEnabled then 1 else S.rules.swell(S.cfg.motion, amount)
	if from == 1 then
		return
	end
	local scale = child(node, "UIScale")
	scale.Scale = from
	TweenService
		:Create(scale, TweenInfo.new(0.3, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 })
		:Play()
end
-- Fades a node with everything in it to clear, or back to how it was built.
local full: { [Instance]: { [string]: number } } = setmetatable({}, { __mode = "k" }) :: any
local clear = { "BackgroundTransparency", "TextTransparency", "TextStrokeTransparency" }
function S:Fade(node: Instance, shown: boolean, seconds: number)
	local all = node:GetDescendants()
	table.insert(all, node)
	for _, n in all do
		local props: { string } = if n:IsA("UIStroke")
			then { "Transparency" }
			elseif n:IsA("TextLabel") or n:IsA("TextButton") then clear
			elseif n:IsA("ImageLabel") then { "ImageTransparency" }
			elseif n:IsA("GuiObject") then { "BackgroundTransparency" }
			else {}
		if #props == 0 then
			continue
		end
		local was = full[n]
		if not was then
			was = {}
			for _, key in props do
				was[key] = (n :: any)[key]
			end
			full[n] = was
		end
		local goal: { [string]: any } = {}
		for key, value in was do
			if key == "BackgroundTransparency" and n:GetAttribute("Painted") then
				value = 1
			end
			goal[key] = if shown then value else 1
			if shown then
				(n :: any)[key] = 1
			end
		end
		TweenService:Create(n, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), goal):Play()
	end
end
-- Whether something shows now: while its value changes, or always when urgent.
local marks: { [string]: { value: any, at: number } } = {}
function S:Quiet(key: string, value: any, urgent: boolean?): boolean
	local mark = marks[key]
	if not mark then
		-- What somebody starts with is no news.
		mark = { value = value, at = -math.huge }
		marks[key] = mark
	elseif mark.value ~= value then
		mark = { value = value, at = os.clock() }
		marks[key] = mark
	end
	return S.rules.shown(S.presence, os.clock() - mark.at, urgent) > 0
end
return S
