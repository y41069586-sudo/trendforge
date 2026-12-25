--!strict
-- What a fight looks like: bodies with moving limbs, marked ground, hits that
-- are felt, buttons to strike with and the windows for weapons and classes.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local ContextActionService = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
type Piece = { part: BasePart, offset: CFrame, limb: number, color: Color3 }
type View = {
	node: Instance,
	kind: any,
	model: Model,
	pieces: { Piece },
	limbs: { any },
	bar: any,
	at: Vector3,
	face: number,
	phase: number,
	since: number,
	state: string,
	flash: number,
	lit: boolean,
	from: Vector3,
	legs: boolean,
	shown: boolean,
	veiled: boolean,
}
local views: { [Instance]: View } = {}
local books: { [string]: { any } } = {}
local red = Color3.fromRGB(255, 72, 54)
local gold = Color3.fromRGB(255, 205, 64)
local effects: Folder

local function block(size: Vector3, at: CFrame, color: Color3, clear: number, shape: Enum.PartType?): Part
	local part = Instance.new("Part")
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Shape = shape or Enum.PartType.Block
	part.Material = Enum.Material.Neon
	part.Size = size
	part.CFrame = at
	part.Color = color
	part.Transparency = clear
	part.Parent = effects
	return part
end
local function gone(part: BasePart, seconds: number, goal: any)
	goal.Transparency = 1
	TweenService:Create(part, TweenInfo.new(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), goal):Play()
	Debris:AddItem(part, seconds + 0.05)
end
local function position(): Vector3?
	local root = player.Character and player.Character.PrimaryPart
	return root and root.Position
end
local function near(at: Vector3, far: number): boolean
	local me = position()
	return me ~= nil and (me - at).Magnitude < far
end

-- Bodies ------------------------------------------------------------------
local function head(model: Model, kind: any, tall: number): any
	local gui = Instance.new("BillboardGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Life"
	gui.Size = UDim2.fromScale(if kind.boss then 14 else 5, if kind.boss then 1.8 else 1.1)
	gui.StudsOffsetWorldSpace = Vector3.new(0, tall + 1.4, 0)
	gui.MaxDistance = 110
	gui.LightInfluence = 0
	gui.Adornee = model.PrimaryPart :: BasePart
	local name = Instance.new("TextLabel")
	name.Name = "Title"
	name.Size = UDim2.fromScale(1, 0.58)
	name.BackgroundTransparency = 1
	name.TextScaled = true
	name.Text = S.style:Words(kind.name)
	S.style:Loose(name, "title")
	name.Parent = gui
	local back = Instance.new("Frame")
	back.Name = "Back"
	back.Position = UDim2.fromScale(0.08, 0.64)
	back.Size = UDim2.fromScale(0.84, 0.32)
	back.BackgroundColor3 = Color3.fromRGB(28, 22, 30)
	back.BorderSizePixel = 0
	back.Parent = gui
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = red
	fill.BorderSizePixel = 0
	fill.Parent = back
	for _, node in { back, fill } do
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0.5, 0)
		c.Parent = node
	end
	gui.Parent = model
	return { gui = gui, name = name, back = back, fill = fill }
end
local function make(node: Instance): View?
	local kind = S.cfg.kinds[node:GetAttribute("Kind") or 0]
	local at = node:GetAttribute("At") :: Vector3?
	if not kind or not at then
		return nil
	end
	local model = S.models:Make(kind.model, { plain = true, scale = kind.scale })
	model.Name = kind.name
	local limbs = books[kind.model] or S.rules.limbs(kind.limbs)
	books[kind.model] = limbs
	local root = model.PrimaryPart :: BasePart
	local home = root.CFrame:Inverse()
	local pieces: { Piece } = {}
	local tall, legs = 3, false
	for i, limb in limbs do
		legs = legs or limb.name:match("^Leg") ~= nil
		for n = limb.from, limb.to do
			local part = model:FindFirstChild("P" .. n)
			if part and part:IsA("BasePart") then
				table.insert(pieces, { part = part, offset = home * part.CFrame, limb = i, color = part.Color })
				tall = math.max(tall, part.Position.Y + part.Size.Y / 2)
			end
		end
	end
	model.Parent = effects
	local view: View = {
		node = node,
		kind = kind,
		model = model,
		pieces = pieces,
		limbs = limbs,
		bar = head(model, kind, tall),
		at = at,
		face = 0,
		phase = (node:GetAttribute("Kind") :: number) * 1.3 + at.X,
		since = os.clock(),
		state = (node:GetAttribute("State") :: string?) or "rest",
		flash = 0,
		lit = false,
		from = at,
		legs = legs,
		shown = true,
		veiled = false,
	}
	return view
end
-- Turns of each limb in degrees and the pose of the whole body.
local function pose(v: View, now: number): (CFrame, (string) -> CFrame)
	local t = now - v.since
	local boss = v.kind.boss
	local swing = math.sin(v.phase)
	local moving = v.state == "walk"
	local lift, lean, squash = 0, 0, 0
	local arms, spread = 0, 0
	if moving then
		lift = if v.legs then math.abs(swing) * 0.18 else math.abs(math.sin(v.phase * 0.6)) * 1.1
		lean = -6
	elseif v.state == "warn" then
		-- Drawing back, faster and faster, tells everybody what comes.
		local k = math.min(1, t / 0.7)
		lean = 16 * k
		arms = 165 * k
		spread = 14 * k
		squash = 0.05 * k
		lift = math.sin(t * (18 + 22 * k)) * 0.06 * k
	elseif v.state == "recover" then
		local k = math.max(0, 1 - t / 0.5)
		lean = -26 * k
		arms = 70 * k
		squash = -0.08 * k
	elseif v.state == "hurt" then
		local k = math.max(0, 1 - t / 0.3)
		lean = 24 * k
		arms = 40 * k
		spread = 50 * k
		lift = 0.7 * math.sin(math.min(1, t / 0.3) * math.pi)
	else
		lift = math.sin(now * 2 + v.phase) * 0.06
	end
	local scale = v.kind.scale or 1
	local base = CFrame.new(v.at + Vector3.new(0, (lift + squash) * scale, 0)) * CFrame.Angles(0, v.face, 0) * CFrame.Angles(math.rad(lean), 0, 0)
	return base, function(name: string): CFrame
		local side = if name:sub(-1) == "L" then -1 else 1
		local group = name:sub(1, -2)
		if group == "Leg" then
			local go = if moving then swing * side * 42 else 0
			return CFrame.Angles(math.rad(go), 0, 0)
		elseif group == "Arm" then
			local go = if moving then -swing * side * 34 else math.sin(now * 2 + v.phase) * 4
			return CFrame.Angles(math.rad(arms + go), 0, math.rad(spread * side))
		elseif group == "Wing" then
			return CFrame.Angles(0, math.rad(side * (18 + math.sin(now * (if moving then 13 else 7) + v.phase) * 32)), 0)
		elseif name == "Head" then
			return CFrame.Angles(math.rad(-lean * 0.6), math.rad(if moving then 0 else math.sin(now * 0.8 + v.phase) * 16), 0)
		elseif name == "Tail" then
			return CFrame.Angles(0, math.rad(math.sin(now * 4 + v.phase) * (if boss then 16 else 24)), 0)
		end
		return CFrame.identity
	end
end
local function draw(v: View, now: number)
	local base, turn = pose(v, now)
	local scale = v.kind.scale or 1
	local places: { CFrame } = {}
	for i, limb in v.limbs do
		local joint = CFrame.new(limb.x * scale, limb.y * scale, limb.z * scale)
		places[i] = base * joint * turn(limb.name) * joint:Inverse()
	end
	local parts, frames = {}, {}
	for i, piece in v.pieces do
		parts[i] = piece.part
		frames[i] = places[piece.limb] * piece.offset
	end
	table.insert(parts, v.model.PrimaryPart :: BasePart)
	table.insert(frames, base)
	workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
	local lit = now < v.flash
	if lit ~= v.lit then
		v.lit = lit
		for _, piece in v.pieces do
			piece.part.Color = if lit then piece.color:Lerp(Color3.new(1, 1, 1), 0.8) else piece.color
		end
	end
end
-- Beaten enemies fall apart into their own blocks.
local function shatter(v: View)
	local n = 0
	for _, piece in v.pieces do
		if piece.part.Transparency < 1 and n < (if v.kind.boss then 40 else 14) then
			n += 1
			local bit = piece.part:Clone()
			bit.Color = piece.color
			bit.Parent = effects
			local away = (piece.part.Position - v.at) * Vector3.new(1, 0, 1)
			away = if away.Magnitude > 0.1 then away.Unit else Vector3.new(math.sin(n), 0, math.cos(n))
			local far = (3 + n % 4) * (if v.kind.boss then 2.4 else 1)
			gone(bit, 0.55 + n % 3 * 0.1, {
				CFrame = piece.part.CFrame * CFrame.Angles(n, n * 2, 0) + away * far + Vector3.new(0, 2.5 - n % 5, 0),
				Size = piece.part.Size * 0.25,
			})
		end
	end
end
local function hide(v: View, hidden: boolean)
	if v.shown == not hidden then
		return
	end
	v.shown = not hidden
	v.veiled = false
	for _, piece in v.pieces do
		piece.part.LocalTransparencyModifier = if hidden then 1 else 0
	end
	v.bar.gui.Enabled = not hidden
end

-- A giant between the camera and the player turns to glass, or nobody sees a thing.
local function veil(v: View)
	local camera, me = workspace.CurrentCamera, position()
	if not v.kind.boss or not camera or not me then
		return
	end
	local from, way = camera.CFrame.Position, me - camera.CFrame.Position
	local tall = math.max(way.Magnitude, 0.1)
	local along = math.clamp((v.at + Vector3.new(0, 6, 0) - from):Dot(way.Unit), 0, tall)
	local gap = ((from + way.Unit * along) - v.at) * Vector3.new(1, 0, 1)
	local veiled = along < tall - 3 and gap.Magnitude < v.kind.size * 1.25
	if veiled ~= v.veiled then
		v.veiled = veiled
		for _, piece in v.pieces do
			piece.part.LocalTransparencyModifier = if veiled then 0.75 else 0
		end
	end
end

-- Marked ground -----------------------------------------------------------
local function warn(data: any)
	local first = data.shapes[1]
	if not first or not near(Vector3.new(first.x, data.y, first.z), 150) then
		return
	end
	local v = views[S.folder:FindFirstChild("Foe" .. data.foe)]
	for _, shape in data.shapes do
		local flat: CFrame
		local full: Vector3
		local form = Enum.PartType.Block
		local start: Vector3
		if shape.kind == "disc" then
			form = Enum.PartType.Cylinder
			flat = CFrame.new(shape.x, data.y + 0.12, shape.z) * CFrame.Angles(0, 0, math.rad(90))
			full = Vector3.new(0.12, shape.size * 2, shape.size * 2)
			start = Vector3.new(0.14, 0.4, 0.4)
		else
			local from = Vector3.new(shape.x, data.y + 0.12, shape.z)
			local ahead = Vector3.new(shape.dx, 0, shape.dz)
			flat = CFrame.lookAt(from + ahead * shape.long / 2, from + ahead * shape.long)
			full = Vector3.new(shape.size * 2, 0.12, shape.long)
			start = Vector3.new(0.4, 0.14, shape.long)
		end
		local area = block(full, flat, red, 0.72, form)
		local fill = block(start, flat + Vector3.new(0, 0.05, 0), red:Lerp(gold, 0.35), 0.42, form)
		TweenService:Create(fill, TweenInfo.new(data.seconds, Enum.EasingStyle.Linear), { Size = full + (if shape.kind == "disc" then Vector3.new(0.02, 0, 0) else Vector3.new(0, 0.02, 0)) }):Play()
		task.delay(data.seconds, function()
			gone(area, 0.2, {})
			gone(fill, 0.28, { Color = Color3.new(1, 1, 1) })
			-- What comes down or flies along when time is up.
			if data.move == "spit" and v then
				local ball = block(Vector3.new(2, 2, 2) * (v.kind.scale or 1), flat + Vector3.new(0, 2.5, 0) - flat.LookVector * shape.long / 2, S.tone(v.kind), 0, Enum.PartType.Ball)
				gone(ball, 0.35, { Position = flat.Position + Vector3.new(0, 2.5, 0) + flat.LookVector * shape.long / 2 })
			elseif data.move == "rain" then
				local rock = block(Vector3.new(3, 3, 3), CFrame.new(shape.x, data.y + 30, shape.z), if v then S.tone(v.kind) else red, 0, Enum.PartType.Ball)
				gone(rock, 0.22, { Position = Vector3.new(shape.x, data.y + 1, shape.z) })
			elseif shape.kind == "disc" then
				local ring = block(Vector3.new(0.5, shape.size, shape.size), flat, Color3.new(1, 1, 1), 0.5, Enum.PartType.Cylinder)
				gone(ring, 0.3, { Size = Vector3.new(0.1, shape.size * 2.3, shape.size * 2.3) })
			end
		end)
	end
	if v and v.kind.boss then
		task.delay(data.seconds, function()
			if S.feel then
				S.feel:Cue("slam", v.at)
			end
		end)
	end
end

-- Strikes -----------------------------------------------------------------
local numbers = 0
local function number(at: Vector3, text: string, color: Color3, big: boolean)
	numbers += 1
	local holder = block(Vector3.new(0.1, 0.1, 0.1), CFrame.new(at), color, 1)
	local gui = Instance.new("BillboardGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Size = UDim2.fromScale(if big then 5 else 3.4, if big then 2.1 else 1.5)
	gui.StudsOffset = Vector3.new(numbers % 3 - 1, 0, 0)
	gui.AlwaysOnTop = true
	gui.LightInfluence = 0
	gui.MaxDistance = 90
	gui.Adornee = holder
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.TextScaled = true
	label.Text = text
	S.style:Loose(label, "value")
	label.TextColor3 = color
	label.Parent = gui
	gui.Parent = holder
	local info = TweenInfo.new(0.6, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	TweenService:Create(gui, info, { StudsOffset = Vector3.new(numbers % 3 - 1, 3.2, 0) }):Play()
	TweenService:Create(label, info, { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
	Debris:AddItem(holder, 0.65)
end
local function swung(data: any)
	local who = Players:GetPlayerByUserId(data.who)
	local root = who and who.Character and who.Character.PrimaryPart
	if not root or not near(root.Position, 130) then
		return
	end
	local mine = who == player
	local color = if data.strong then gold else Color3.new(1, 1, 1)
	local style = (if data.special then S.rules.specials else S.rules.styles)[data.style]
	local base = CFrame.lookAt(root.Position, root.Position + root.CFrame.LookVector * Vector3.new(1, 0, 1))
	if data.style == "ranged" then
		local targets = data.hits
		if #targets == 0 then
			targets = { { at = (base * CFrame.new(0, -2, -style.reach * 0.7)).Position } }
		end
		for _, hit in targets do
			local from, to = root.Position + Vector3.new(0, 0.6, 0), hit.at + Vector3.new(0, 2.4, 0)
			local bolt = block(Vector3.new(0.5, 0.5, 3.2), CFrame.lookAt(from, to), color, 0)
			gone(bolt, 0.16, { Position = to })
		end
	elseif data.special or data.style == "heavy" then
		local ring = block(Vector3.new(0.4, 4, 4), base * CFrame.new(0, -2.3, 0) * CFrame.Angles(0, 0, math.rad(90)), color, 0.3, Enum.PartType.Cylinder)
		gone(ring, 0.32, { Size = Vector3.new(0.1, style.reach * 2, style.reach * 2) })
	end
	if data.style == "blade" then
		-- A trail of light along the way of the blade.
		local n, open = if data.special then 18 else 9, if data.special then 360 else 130
		for i = 1, n do
			local a = math.rad((i / n - 0.5) * open * (if data.strong then -1 else 1))
			local r = style.reach * 0.62
			local bit = block(Vector3.new(0.35, 0.35 + i / n * 0.5, r * math.rad(open) / n * 1.2), base * CFrame.Angles(0, a, 0) * CFrame.new(0, 0.1, -r) * CFrame.Angles(0, math.rad(90), 0), color, 0.75 - i / n * 0.6)
			gone(bit, 0.12 + i / n * 0.14, {})
		end
	end
	for _, hit in data.hits do
		local v = views[S.folder:FindFirstChild("Foe" .. hit.foe)]
		if v then
			v.flash = os.clock() + 0.09
			local tall = 2 + 2.4 * (v.kind.scale or 1)
			local tone = S.tone(v.kind)
			number(hit.at + Vector3.new(0, tall, 0), S.short(data.amount), if mine then color else Color3.fromRGB(190, 196, 206), data.strong and mine)
			for i = 1, if data.strong then 6 else 3 do
				local a = i * 2.1 + numbers
				local bit = block(Vector3.new(0.7, 0.7, 0.7), CFrame.new(hit.at + Vector3.new(0, tall * 0.6, 0)), if i % 2 == 0 then tone else color, 0)
				gone(bit, 0.3, { Position = hit.at + Vector3.new(math.sin(a) * 4, tall * 0.6 + (i % 3) * 1.4, math.cos(a) * 4), Size = Vector3.new(0.1, 0.1, 0.1) })
			end
		end
	end
	if mine and S.feel then
		S.feel:Cue(if #data.hits == 0 then "swing" elseif data.strong then "smash" else "hit")
	end
end

-- Buttons -----------------------------------------------------------------
local ui: any = {}
local held = false
local function strike(special: boolean)
	if ui.main and not ui.main.Visible then
		return
	end
	S.net:Request("strike", { special = special })
end
local function pace(): number
	local style = S.rules.styles[player:GetAttribute("Style") or "blade"]
	return if style then style.pace else 0.5
end
local function hold(on: boolean)
	if held == on then
		return
	end
	held = on
	task.spawn(function()
		while held do
			strike(false)
			task.wait(pace() + 0.02)
		end
	end)
end
local function controls()
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Fight"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 7
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui:SetAttribute("Under", true)
	local row = Instance.new("Frame")
	row.Name = "Row"
	row.AnchorPoint = Vector2.new(0.5, 1)
	row.Position = UDim2.new(0.5, 0, 1, -12)
	row.Size = UDim2.fromOffset(300, 132)
	row.BackgroundTransparency = 1
	row.Parent = gui
	local function key(name: string, text: string, x: number, wide: number, high: number, main: boolean): TextButton
		local button = Instance.new("TextButton")
		button.Name = name
		button.AnchorPoint = Vector2.new(0.5, 1)
		button.Position = UDim2.new(0.5, x, 1, 0)
		button.Size = UDim2.fromOffset(wide, high)
		button.Text = S.style:Words(text)
		button.TextSize = if main then 24 else 17
		S.style:Button(button, main)
		-- It answers with the blow itself.
		button:SetAttribute("Act", "none")
		button.Parent = row
		return button
	end
	local main = key("Strike", "Attack", -52, 168, 66, true)
	main.MouseButton1Down:Connect(function()
		hold(true)
	end)
	main.MouseButton1Up:Connect(function()
		hold(false)
	end)
	main.MouseLeave:Connect(function()
		hold(false)
	end)
	local special = key("Special", "Special", 88, 100, 66, false)
	special.Activated:Connect(function()
		strike(true)
	end)
	local boss = Instance.new("Frame")
	boss.Name = "Boss"
	boss.AnchorPoint = Vector2.new(0.5, 0)
	boss.Position = UDim2.fromScale(0.5, 0)
	boss.Size = UDim2.fromOffset(300, 54)
	boss.BackgroundColor3 = Color3.fromRGB(20, 18, 28)
	boss.BackgroundTransparency = 0.25
	boss.BorderSizePixel = 0
	boss.Visible = false
	boss.Parent = row
	local name = Instance.new("TextLabel")
	name.Name = "Title"
	name.Size = UDim2.new(1, 0, 0, 24)
	name.BackgroundTransparency = 1
	S.style:Loose(name, "title")
	name.TextSize = 19
	name.Text = ""
	name.Parent = boss
	local back = Instance.new("Frame")
	back.Name = "Back"
	back.Position = UDim2.fromOffset(8, 28)
	back.Size = UDim2.new(1, -16, 0, 18)
	back.BackgroundColor3 = Color3.fromRGB(28, 22, 30)
	back.BorderSizePixel = 0
	back.Parent = boss
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = red
	fill.BorderSizePixel = 0
	fill.Parent = back
	for _, node in { boss, back, fill } do
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0, 9)
		c.Parent = node
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	ui = { gui = gui, row = row, main = main, special = special, boss = boss, name = name, fill = fill }
	local function begin(special_: boolean)
		return function(_: string, state: Enum.UserInputState)
			if special_ then
				if state == Enum.UserInputState.Begin then
					strike(true)
				end
			else
				hold(state == Enum.UserInputState.Begin)
			end
			return Enum.ContextActionResult.Pass
		end
	end
	ContextActionService:BindAction("Strike", begin(false), false, Enum.UserInputType.MouseButton1, Enum.KeyCode.F, Enum.KeyCode.ButtonR2)
	ContextActionService:BindAction("Special", begin(true), false, Enum.KeyCode.Q, Enum.KeyCode.ButtonL2)
end
local function screen()
	local me = position()
	if not me or not ui.gui then
		return
	end
	-- Beside other things to do the buttons come out where enemies are.
	local close = not S.cfg.share
	local boss: View? = nil
	for _, v in views do
		local far = (v.at - me).Magnitude
		close = close or far < 90
		if v.kind.boss and v.state ~= "down" and far < 75 then
			boss = v
		end
	end
	ui.main.Visible, ui.special.Visible = close, close
	local left = ((player:GetAttribute("SpecialAt") :: number?) or 0) - workspace:GetServerTimeNow()
	ui.special.Text = if left > 0 then tostring(math.ceil(left)) else S.style:Words(S.cfg.classes[player:GetAttribute("Class") or 1].special)
	ui.special.TextSize = if left > 0 then 26 elseif #ui.special.Text > 7 then 14 else 17
	ui.boss.Visible = boss ~= nil
	if boss then
		local star = (boss.node:GetAttribute("Stars") :: number?) or 0
		ui.name.Text = S.style:Words(boss.kind.name .. (if star > 0 then `, {star} {if star == 1 then "star" else "stars"}` else ""))
		ui.fill.Size = UDim2.fromScale((boss.node:GetAttribute("Health") :: number?) or 1, 1)
	end
end

-- Windows -----------------------------------------------------------------
local function picture(parent: Instance, model: string, size: UDim2, at: UDim2, flat: boolean)
	local view = Instance.new("ViewportFrame")
	view.Name = "Picture"
	view.Size = size
	view.Position = at
	view.BackgroundTransparency = 1
	view.Ambient = Color3.fromRGB(195, 198, 205)
	local camera = Instance.new("Camera")
	camera.FieldOfView = 34
	camera.Parent = view
	view.CurrentCamera = camera
	local thing = S.models:Make(model, { plain = true })
	local low, high = Vector3.new(99, 99, 99), Vector3.new(-99, -99, -99)
	for _, part in thing:GetChildren() do
		if part:IsA("BasePart") and part.Transparency < 1 then
			local half = part.Size / 2
			low = low:Min(part.Position - half)
			high = high:Max(part.Position + half)
		end
	end
	local middle, big = (low + high) / 2, (high - low).Magnitude
	camera.CFrame = CFrame.lookAt(middle + (if flat then Vector3.new(0.9, 0.35, 0.25) else Vector3.new(0.5, 0.25, -1)).Unit * big * 1.75, middle)
	if flat then
		camera.CFrame *= CFrame.Angles(0, 0, math.rad(-40))
	end
	thing.Parent = view
	view.Parent = parent
end
local function weapons(body: ScrollingFrame, window: any)
	S.dock:List(body)
	local at = (player:GetAttribute("Arm") :: number?) or 1
	local class = S.cfg.classes[(player:GetAttribute("Class") :: number?) or 1]
	for i, weapon in S.cfg.weapons do
		local mine = i <= at
		local row = S.dock:Row(body, {
			order = if i == at + 1 then -2 elseif i == at then -1 else i,
			title = `{weapon.name} {class.weapon}`,
			about = if i == at then `In your hand. Power {S.short(weapon.power)}` elseif mine then `Power {S.short(weapon.power)}, you have a better one` else `Power {S.short(weapon.power)}`,
			icon = "sword",
			side = 118,
		})
		local old = row:FindFirstChildWhichIsA("ViewportFrame", true)
		if old and old.Parent then
			picture(old.Parent, class.model .. i, old.Size, old.Position, true);
			(old :: ViewportFrame).Visible = false
		end
		if i == at + 1 then
			local button: TextButton
			button = S.dock:Act(row, S.short(weapon.price), true, function()
				S.net:Ask("arm", {}, function(ok)
					S.style:Act(if ok then "buy" else "deny", button)
					if ok then
						task.delay(0.3, function()
							window:Refresh()
						end)
					else
						S.style:Shake(button)
						button.Text = `{S.short(math.max(1, weapon.price - ((player:GetAttribute("Coins") :: number?) or 0)))} more`
					end
				end)
			end)
		elseif not mine then
			S.dock:Label(row, "soft", S.short(weapon.price), UDim2.fromOffset(100, 24), UDim2.new(1, -110, 0.5, -12), 17)
		end
	end
end
local function classes(body: ScrollingFrame, window: any)
	S.dock:List(body)
	local at = (player:GetAttribute("Class") :: number?) or 1
	local stage = (player:GetAttribute("Rung") :: number?) or 1
	for i, class in S.cfg.classes do
		local free = stage >= class.from
		local row = S.dock:Row(body, {
			order = i,
			title = class.name,
			about = if free then class.about else `Opens when you reach {S.cfg.kinds[class.from].many}`,
			icon = "shield",
			side = 118,
		})
		local old = row:FindFirstChildWhichIsA("ViewportFrame", true)
		if old and old.Parent then
			picture(old.Parent, class.model .. math.max(3, math.min(#S.cfg.weapons, (player:GetAttribute("Arm") :: number?) or 1)), old.Size, old.Position, true);
			(old :: ViewportFrame).Visible = false
		end
		if i == at then
			S.dock:Label(row, "soft", "Chosen", UDim2.fromOffset(100, 24), UDim2.new(1, -110, 0.5, -12), 17)
		elseif free then
			S.dock:Act(row, "Choose", true, function()
				S.net:Ask("class", { index = i }, function(ok)
					S.style:Act(if ok then "buy" else "deny", row)
					window:Refresh()
				end)
			end)
		end
	end
end
-- Gates open only for whoever earned it.
local function gates()
	local map = workspace:WaitForChild("Map")
	local seen: { [string]: boolean } = {}
	for _, kind in S.cfg.kinds do
		local area = kind.area
		if seen[area] then
			continue
		end
		seen[area] = true
		local room = map:WaitForChild(area)
		local function update()
			local open = player:GetAttribute("Open_" .. area) == true
			for _, part in room:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Lock") then
					part.CanCollide = not open and part.Name:match("^LockBar") ~= nil
					part.Transparency = if open then 1 else 0
					local gui = part:FindFirstChildOfClass("SurfaceGui")
					if gui then
						gui.Enabled = not open
					end
				end
			end
		end
		player:GetAttributeChangedSignal("Open_" .. area):Connect(update)
		update()
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/foes"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.feel = ctx.systems["fx/feel"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	S.tone = function(kind: any): Color3
		return Color3.fromHex(kind.color)
	end
	effects = Instance.new("Folder")
	effects.Name = "FoeViews"
	effects.Parent = workspace
	S.net.Message:Connect(function(topic, data)
		if topic == "warn" then
			warn(data)
		elseif topic == "swing" then
			swung(data)
		end
	end)
	S.Views = views
end
function S:Start()
	S.folder = workspace:WaitForChild("Foes")
	controls()
	local arms = S.dock:Window({ id = "Weapons", label = "Weapons", title = "Weapons", icon = "sword", order = 1, wallet = true, fill = weapons })
	if #S.cfg.classes > 1 then
		local window = S.dock:Window({ id = "Classes", label = "Fighter", title = "How you fight", icon = "shield", order = 3, fill = classes })
		player:GetAttributeChangedSignal("Rung"):Connect(function()
			for _, class in S.cfg.classes do
				if class.from > 1 and class.from == player:GetAttribute("Rung") then
					window:Badge("!")
				end
			end
			window:Refresh()
		end)
		S.dock.Opened.Event:Connect(function(id)
			if id == "Classes" then
				window:Badge(nil)
			end
		end)
	end
	local function offer()
		local after = S.cfg.weapons[((player:GetAttribute("Arm") :: number?) or 1) + 1]
		arms:Badge(if after and ((player:GetAttribute("Coins") :: number?) or 0) >= after.price then "!" else nil)
	end
	player:GetAttributeChangedSignal("Coins"):Connect(offer)
	player:GetAttributeChangedSignal("Arm"):Connect(function()
		offer()
		arms:Refresh()
	end)
	task.spawn(gates)
	local passed, slow = 0, 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		slow += dt
		if passed < 1 / 40 then
			return
		end
		local step = passed
		passed = 0
		local now = os.clock()
		for _, v in views do
			local state = (v.node:GetAttribute("State") :: string?) or "rest"
			local at = (v.node:GetAttribute("At") :: Vector3?) or v.at
			if state ~= v.state then
				if state == "down" then
					shatter(v)
				elseif v.state == "down" then
					v.at = at
				end
				v.from = v.at
				v.state, v.since = state, now
			end
			local alive = state ~= "down"
			hide(v, not alive)
			if not alive then
				continue
			end
			local before = v.at
			v.at = v.at:Lerp(at, 1 - math.exp(-step * (if state == "recover" then 16 else 11)))
			-- Leaping bodies fly in a bow.
			local way = Vector3.new(at.X - v.from.X, 0, at.Z - v.from.Z).Magnitude
			if state == "recover" and v.kind.attack == "leap" and way > 2 then
				local done = 1 - math.clamp(Vector3.new(at.X - v.at.X, 0, at.Z - v.at.Z).Magnitude / way, 0, 1)
				v.at = Vector3.new(v.at.X, at.Y + math.sin(done * math.pi) * 4, v.at.Z)
			end
			local moved = (v.at - before) * Vector3.new(1, 0, 1)
			v.phase += moved.Magnitude * 1.5 / (v.kind.scale or 1)
			local aim = v.node:GetAttribute("Aim") :: Vector3?
			local look = if state == "rest" then moved else (aim or at) - v.at
			if Vector3.new(look.X, 0, look.Z).Magnitude > 0.05 then
				local face = math.atan2(-look.X, -look.Z)
				local turn = (face - v.face + math.pi) % (2 * math.pi) - math.pi
				v.face += turn * math.min(1, step * 9)
			end
			draw(v, now)
			veil(v)
			local health = (v.node:GetAttribute("Health") :: number?) or 1
			v.bar.fill.Size = UDim2.fromScale(math.clamp(health, 0, 1), 1)
			v.bar.back.Visible = health < 1
		end
		if slow >= 0.2 then
			slow = 0
			screen()
		end
	end)
	-- Bodies exist only around the player.
	while true do
		local me = position() or (workspace.CurrentCamera and workspace.CurrentCamera.CFrame.Position)
		for _, node in if me then S.folder:GetChildren() else {} do
			local at = node:GetAttribute("At") :: Vector3?
			local far = if at then (at - (me :: Vector3)).Magnitude else math.huge
			local v = views[node]
			if not v and far < 170 then
				views[node] = make(node) :: any
			elseif v and far > 200 then
				v.model:Destroy()
				views[node] = nil
			end
		end
		task.wait(0.4)
	end
end
return S
