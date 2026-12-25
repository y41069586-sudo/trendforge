--!strict
-- What a launch looks like: the meter, the flight with its own camera, zones that
-- open one after another and the find at the end. Only this player's screen.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local GuiService = game:GetService("GuiService")
local ContextActionService = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
local band = 230

local function words(parent: Instance, name: string, size: UDim2, at: UDim2, max: number): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Size = size
	l.Position = at
	l.BackgroundTransparency = 1
	-- Letters on the card follow its plate, all others stand over the world.
	if parent:IsA("ScreenGui") then
		S.style:Loose(l, "title")
	else
		S.style:Text(l, "title")
	end
	l.TextScaled = true
	l.Text = ""
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = max
	cap.Parent = l
	l.Parent = parent
	return l
end
local function round(node: Instance, r: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, r)
	c.Parent = node
end
local function block(name: string, size: Vector3, at: CFrame, color: Color3, material: Enum.Material, shape: Enum.PartType?): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Shape = shape or Enum.PartType.Block
	part.Size = size
	part.CFrame = at
	part.Color = color
	part.Material = material
	return part
end

-- Screen ------------------------------------------------------------------
local ui: any = {}
local function screen()
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Launch"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 12
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	local tap = Instance.new("TextButton")
	tap.Name = "Tap"
	tap.Size = UDim2.fromScale(1, 1)
	tap.BackgroundTransparency = 1
	tap.Text = ""
	tap.AutoButtonColor = false
	tap.Visible = false
	tap.Parent = gui
	local bar = Instance.new("Frame")
	bar.Name = "Meter"
	bar.AnchorPoint = Vector2.new(0.5, 0)
	local tall = S.cfg.meter == "tower"
	if tall then
		bar.AnchorPoint = Vector2.new(0, 0.5)
		bar.Position = UDim2.new(0.5, 90, 0.44, 0)
		bar.Size = UDim2.new(0, 44, 0.5, 0)
	else
		bar.Position = UDim2.fromScale(0.5, 0.66)
		bar.Size = UDim2.new(0.5, 0, 0, 34)
	end
	S.style:Panel(bar, "main")
	bar.Visible = false
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = if tall then Vector2.new(44, 330) else Vector2.new(460, 34)
	limit.Parent = bar
	-- Field colors follow the grades of the shared rules.
	local tones = { Weak = "58636f", Good = "3f9ee8", Great = "8ce04a", Perfect = "ffc83d" }
	for i, g in S.rules.grades do
		local last = if i == 1 then 1 else S.rules.grades[i - 1].from
		local field = Instance.new("Frame")
		field.Name = g.name
		-- The best field is wide enough to be seen, whatever the rules say.
		if tall then
			field.Position = UDim2.new(0, 4, 1 - last, 4)
			field.Size = UDim2.new(1, -8, last - g.from, -4)
		else
			field.Position = UDim2.new(g.from, 4, 0, 4)
			field.Size = UDim2.new(last - g.from, -8 + 4, 1, -8)
		end
		field.BackgroundColor3 = Color3.fromHex(tones[g.name])
		field.BorderSizePixel = 0
		field.Parent = bar
	end
	local needle = Instance.new("Frame")
	needle.Name = "Needle"
	needle.AnchorPoint = Vector2.new(0.5, 0.5)
	needle.Position = if tall then UDim2.fromScale(0.5, 1) else UDim2.fromScale(0, 0.5)
	needle.Size = if tall then UDim2.fromOffset(60, 8) else UDim2.fromOffset(8, 46)
	needle.BackgroundColor3 = S.style.colors.ink
	needle.BorderSizePixel = 0
	needle.ZIndex = 3
	round(needle, 3)
	needle.Parent = bar
	bar.Parent = gui
	ui.gui, ui.tap, ui.bar, ui.needle = gui, tap, bar, needle
	ui.tip = words(gui, "Tip", UDim2.new(0.6, 0, 0, 24), UDim2.new(0.5, 0, 0.66, 46), 18)
	ui.grade = words(gui, "Grade", UDim2.new(0.6, 0, 0, 52), UDim2.fromScale(0.5, 0.42), 46)
	ui.zone = words(gui, "Zone", UDim2.new(0.6, 0, 0, 30), UDim2.fromScale(0.5, 0.06), 26)
	ui.count = words(gui, "Count", UDim2.new(0.6, 0, 0, 50), UDim2.new(0.5, 0, 0.06, 32), 46)
	local card = Instance.new("Frame")
	card.Name = "Card"
	card.AnchorPoint = Vector2.new(0.5, 1)
	card.Position = UDim2.new(0.5, 0, 1, -14)
	card.Size = UDim2.new(0.56, 0, 0, 96)
	S.style:Panel(card, "main")
	card.Visible = false
	local wide = Instance.new("UISizeConstraint")
	wide.MaxSize = Vector2.new(430, 96)
	wide.Parent = card
	local old = card:FindFirstChild("Edge")
	if old then
		old:Destroy()
	end
	local edge = Instance.new("UIStroke")
	edge.Name = "Rarity"
	edge.Thickness = 3
	edge.Parent = card
	ui.edge = edge
	ui.name = words(card, "Name", UDim2.new(1, -20, 0, 38), UDim2.new(0.5, 0, 0, 10), 30)
	ui.odds = words(card, "Odds", UDim2.new(1, -20, 0, 26), UDim2.new(0.5, 0, 0, 54), 20)
	card.Parent = gui
	ui.card = card
	if S.cfg.button then
		S.controls()
	end
end
local pop: (GuiObject) -> ()
-- The large button everybody finds: the object itself and what it does. Beside
-- it launches that repeat by themselves and the lucky ones.
S.showControls = function() end
function S.controls()
	-- On a layer of its own, windows cover it.
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Controls"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 7
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui:SetAttribute("Under", true)
	gui.Parent = player:WaitForChild("PlayerGui")
	local row = Instance.new("Frame")
	row.Name = "Controls"
	row.AnchorPoint = Vector2.new(0.5, 1)
	row.Position = UDim2.new(0.5, 0, 1, -12)
	row.Size = UDim2.fromOffset(420, 92)
	row.BackgroundTransparency = 1
	row.Parent = gui
	local function key(name: string, text: string, x: number, wide: number, high: number, color: string, topic: string): TextButton
		local button = Instance.new("TextButton")
		button.Name = name
		button.AnchorPoint = Vector2.new(0.5, 1)
		button.Position = UDim2.new(0.5, x, 1, 0)
		button.Size = UDim2.fromOffset(wide, high)
		button.Text = text
		button.TextSize = 30
		S.style:Button(button, true, Color3.fromHex(color))
		button.Activated:Connect(function()
			S.net:Request(topic, {})
		end)
		button.Parent = row
		return button
	end
	local main = key("Go", string.upper(S.cfg.action), 0, 210, 84, "ffd21f", "launch")
	-- Room for the picture on its left.
	main:SetAttribute("Inset", 66)
	local view = Instance.new("ViewportFrame")
	view.Name = "Picture"
	view.BackgroundTransparency = 1
	view.Position = UDim2.fromOffset(2, -10)
	view.Size = UDim2.fromOffset(84, 90)
	view.Ambient = Color3.fromRGB(200, 200, 205)
	local eye = Instance.new("Camera")
	eye.FieldOfView = 36
	eye.CFrame = CFrame.lookAt(Vector3.new(2.4, 1.2, -9), Vector3.new(0, 0, 0))
	eye.Parent = view
	view.CurrentCamera = eye
	view.ZIndex = 4
	S.models:Make(S.cfg.object, { plain = true }).Parent = view
	view.Parent = main
	local auto = key("Auto", "AUTO", 160, 92, 62, "ff4b4b", "auto")
	local lucky = key("Lucky", "LUCKY", -160, 92, 62, "7ddc4a", "lucky")
	local function show()
		row.Visible = not (player:GetAttribute("Flying") or player:GetAttribute("Busy") or S.metering)
		local on = player:GetAttribute("AutoOn")
		auto.Text = if on then "STOP" else "AUTO"
		-- Grey-red as long as it is not owned.
		auto:SetAttribute("Tone", Color3.fromHex(if on then "57e08a" elseif player:GetAttribute("AutoOwned") then "ff4b4b" else "b98585"))
		local left = tonumber(player:GetAttribute("LuckyThrows")) or 0
		lucky.Visible = left > 0
		lucky.Text = `LUCKY\n{if player:GetAttribute("LuckyOn") then "ON" else left}`
	end
	S.showControls = show
	for _, name in { "Flying", "Busy", "AutoOn", "AutoOwned", "LuckyThrows", "LuckyOn" } do
		player:GetAttributeChangedSignal(name):Connect(show)
	end
	show()
end
function pop(node: GuiObject)
	local scale = node:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = node
	scale.Scale = 1 - 0.6 * S.style.cfg.motion
	TweenService:Create(scale, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end
-- Other interfaces step back during a flight.
local function others(show: boolean)
	local gui = player:FindFirstChild("PlayerGui")
	for _, name in { "Status", "Dock" } do
		local screenGui = gui and gui:FindFirstChild(name)
		if screenGui and screenGui:IsA("ScreenGui") then
			screenGui.Enabled = show
		end
	end
end

-- Meter -------------------------------------------------------------------
local meter: { start: number, period: number }? = nil
local function release()
	local m = meter
	if not m then
		return
	end
	local at = workspace:GetServerTimeNow()
	if at - m.start < 0.3 then
		return
	end
	meter = nil
	S.net:Request("release", { at = at })
	S.metering = false
	ContextActionService:UnbindAction("Release")
	ui.tap.Visible = false
	task.delay(0.25, function()
		if not meter then
			ui.bar.Visible = false
			ui.tip.Text = ""
		end
	end)
end
local function start(data: any)
	meter = { start = data.start, period = data.period }
	S.metering = true
	S.showControls()
	ui.bar.Visible, ui.tap.Visible = true, true
	ui.tip.Text = "Tap in the gold"
	pop(ui.bar)
	ContextActionService:BindAction("Release", function(_, state)
		if state == Enum.UserInputState.Begin then
			release()
		end
		return Enum.ContextActionResult.Sink
	end, false, Enum.KeyCode.Space, Enum.KeyCode.ButtonA, Enum.KeyCode.ButtonR2)
end

-- Zones -------------------------------------------------------------------
local home: any = nil
local function air(): Atmosphere
	local a = Lighting:FindFirstChildOfClass("Atmosphere")
	if not a then
		a = Instance.new("Atmosphere")
		a.Density = 0
		a.Parent = Lighting
	end
	return a :: Atmosphere
end
local function remember()
	local a = air()
	home = home
		or {
			clock = Lighting.ClockTime,
			ambient = Lighting.OutdoorAmbient,
			air = { Color = a.Color, Decay = a.Decay, Density = a.Density, Haze = a.Haze },
		}
end
local function mood(zone: any, seconds: number)
	local info = TweenInfo.new(seconds)
	local color = Color3.fromHex(zone.sky)
	TweenService:Create(air(), info, {
		Color = color,
		Decay = color:Lerp(Color3.new(0, 0, 0), 0.35),
		Density = zone.haze,
		Haze = if zone.clock < 5 then 0 else 1.6,
	}):Play()
	TweenService:Create(Lighting, info, { ClockTime = zone.clock, OutdoorAmbient = color:Lerp(Color3.new(1, 1, 1), 0.35) }):Play()
end
local function restore()
	local h = home
	if not h then
		return
	end
	home = nil
	TweenService:Create(air(), TweenInfo.new(0.4), h.air):Play()
	TweenService:Create(Lighting, TweenInfo.new(0.4), { ClockTime = h.clock, OutdoorAmbient = h.ambient }):Play()
end

local function pathOf(pad: BasePart): (number) -> Vector3
	-- The ground would hide a way down, so that flight happens beside the map.
	local from = pad.Position + (if S.cfg.way == "down" then Vector3.new(4000, 2600, 0) else Vector3.new(0, 6, 0))
	local ahead = Vector3.new(pad.CFrame.LookVector.X, 0, pad.CFrame.LookVector.Z).Unit
	local side = Vector3.new(-ahead.Z, 0, ahead.X)
	local way = S.cfg.way
	-- Places hang above everything that stands at home.
	local clear = if S.zones[1].place and way == "up" then 210 else 0
	return function(progress: number): Vector3
		local far = progress * band
		local sway = side * math.sin(progress * 2.3) * 14 * math.min(1, progress * 2)
		if way == "up" then
			return from + Vector3.new(0, far + clear * math.min(1, progress / 0.12), 0) + sway
		elseif way == "down" then
			return from + Vector3.new(0, -far, 0) + sway
		end
		-- Over hills and roofs before the first zone opens.
		return from + ahead * far * 1.25 + Vector3.new(0, 92 * math.min(1, progress * 2.6) + math.sin(progress * 5) * 6, 0) + sway
	end
end
-- Names over doors, the same look as signs of the map.
function S.sign(on: BasePart, text: string)
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 24
	local l = Instance.new("TextLabel")
	l.Size = UDim2.fromScale(0.94, 0.8)
	l.Position = UDim2.fromScale(0.03, 0.1)
	l.BackgroundTransparency = 1
	S.style:Loose(l, "title")
	l.TextScaled = true
	l.Text = text
	l.Parent = gui
	gui.Parent = on
end
-- Middle of the ground of a place, its front looks to the way.
local function stop(index: number, path: (number) -> Vector3, ahead: Vector3): CFrame?
	local place = S.zones[index].place
	if not place then
		return nil
	end
	local way = S.cfg.way
	local at: Vector3
	if way == "across" then
		at = path(index - 0.5) - Vector3.new(0, 46, 0)
	else
		at = path(index - (if way == "up" then 0.88 else 0.12))
		-- The sway of the way must not touch its edge.
		at = path(0) * Vector3.new(1, 0, 1) + Vector3.new(0, at.Y, 0) + ahead * (place.depth / 2 + 24)
	end
	return CFrame.lookAlong(at, -ahead)
end
local function settle(place: any, ground: CFrame, folder: Folder)
	local material = (Enum.Material :: any)[place.material]
	local color, under = Color3.fromHex(place.color), Color3.fromHex(place.under)
	local function slab(name: string, wide: number, deep: number, high: number, top: number, tone: Color3, bright: boolean?)
		local part = block(name, Vector3.new(wide, high, deep), ground * CFrame.new(0, top - high / 2, 0), tone, if bright then Enum.Material.Neon else material)
		if place.round then
			part.Shape = Enum.PartType.Cylinder
			part.Size = Vector3.new(high, deep, wide)
			part.CFrame *= CFrame.Angles(0, 0, math.pi / 2)
		end
		-- The place below stays in the sun.
		part.CastShadow = false
		part.Parent = folder
	end
	-- The ground, a rim that hangs over and earth that gets smaller below.
	slab("Ground", place.width, place.depth, 3, 0, color)
	slab("Rim", place.width + 4, place.depth + 4, 3, -1.4, color:Lerp(Color3.new(0, 0, 0), 0.14))
	slab("Under", place.width * 0.92, place.depth * 0.92, 9, -4.4, under)
	slab("Under", place.width * 0.74, place.depth * 0.74, 9, -13.4, under:Lerp(Color3.new(0, 0, 0), 0.12))
	slab("Under", place.width * 0.46, place.depth * 0.46, 10, -22.4, under:Lerp(Color3.new(0, 0, 0), 0.24))
	-- Who flies up sees nothing but this side, so it shows the colours of the place.
	if S.cfg.way == "up" then
		slab("Shine", place.width * 0.92, place.depth * 0.92, 0.5, -13.2, color, true)
		slab("Shine", place.width * 0.46, place.depth * 0.46, 0.5, -32.2, color:Lerp(Color3.new(1, 1, 1), 0.35), true)
	end
	-- A few things per frame, so the flight stays smooth.
	task.spawn(function()
		for i, p in place.set do
			if i % 6 == 0 then
				task.wait()
				if not folder.Parent then
					return
				end
			end
			local model = S.models:Make(p.model, { scale = p.scale })
			model:PivotTo(ground * CFrame.new(p.at[1], p.y, p.at[2]) * CFrame.Angles(0, -math.rad(p.turn), 0))
			local face = model.PrimaryPart
			if p.sign and face then
				S.sign(face, p.sign)
			end
			model.Parent = folder
		end
	end)
end
local function fill(index: number, path: (number) -> Vector3, ahead: Vector3): Folder
	local zone = S.zones[index]
	local folder = Instance.new("Folder")
	folder.Name = "Zone" .. index
	local seed = Random.new(index * 77)
	local flat = S.cfg.way == "across"
	local ground = stop(index, path, ahead)
	if ground then
		settle(S.zones[index].place, ground, folder)
	end
	-- Zones with land lie on a plateau behind the home map.
	local land: number? = if flat and zone.ground and index > 1 then path(0).Y + 52 else nil
	if land then
		local near, away = path(index - 1), path(index)
		local span = Vector3.new(away.X - near.X, 0, away.Z - near.Z)
		local middle = (near + away) / 2
		local floor = block(
			"Land",
			Vector3.new(1400, 24, band * 1.25 + 1),
			CFrame.lookAlong(Vector3.new(middle.X, land - 12, middle.Z), span),
			Color3.fromHex(zone.ground),
			Enum.Material.Grass
		)
		floor.Parent = folder
	end
	-- A camera that looks up sees less of each height, so more stands there.
	local count = if ground then 24 elseif flat then 11 else 26
	for i = 1, count do
		local at = path(index - 1 + (i - 0.5) / count + if index == 1 then 0.12 else 0)
		local turn = i * 2.4 + seed:NextNumber(-0.4, 0.4)
		local far = if flat then seed:NextNumber(34, 78) else seed:NextNumber(24, 58)
		local offset = if flat
			then Vector3.new(math.cos(turn) * far, seed:NextNumber(-34, -14), math.sin(turn) * far)
			else Vector3.new(math.cos(turn) * far, seed:NextNumber(-8, 8), math.sin(turn) * far)
		if ground and not flat then
			-- Left and right of the way, the place itself stays in sight.
			local side = Vector3.new(-ahead.Z, 0, ahead.X) * (if i % 2 == 0 then 1 else -1)
			offset = side * seed:NextNumber(18, 66) + ahead * seed:NextNumber(-6, 16) + Vector3.new(0, offset.Y, 0)
		end
		local key = zone.scenery[(i - 1) % #zone.scenery + 1]
		local model = S.models:Make(key, { scale = seed:NextNumber(0.7, 1.35) * (if land then 1.7 else 1) })
		if land then
			offset = Vector3.new(offset.X, land - at.Y, offset.Z)
		end
		model:PivotTo(CFrame.new(at + offset) * CFrame.Angles(0, turn, 0))
		-- It hangs over the place where finds show themselves.
		if ground then
			for _, part in model:GetDescendants() do
				if part:IsA("BasePart") then
					part.CastShadow = false
				end
			end
		end
		model.Parent = folder
	end
	-- Small stars far out give a night sky depth while the camera moves.
	if not land and (zone.clock < 6 or zone.clock > 19) then
		for i = 1, 40 do
			local size = seed:NextNumber(0.6, 1.8)
			local turn, far = i * 2.4, seed:NextNumber(80, 170)
			block(
				"Star",
				Vector3.new(size, size, size),
				CFrame.new(
					path(index - 1 + (i - 0.5) / 40)
						+ Vector3.new(math.cos(turn) * far, seed:NextNumber(-40, 40), math.sin(turn) * far)
				),
				if i % 3 == 0 then Color3.fromHex(zone.glow) else Color3.new(1, 1, 1),
				Enum.Material.Neon
			).Parent = folder
		end
	end
	-- Residents of the zone watch from the side, a hint at what waits there.
	local residents = {}
	for _, kind in S.kinds do
		-- Whoever drew a place put its people there.
		if kind.zone == index and not ground then
			table.insert(residents, kind.model)
		end
	end
	for i, key in residents do
		local at = path(index - 1 + i / (#residents + 1))
		local turn = i * 1.9 + index
		local model = S.models:Make(key, { scale = 1.8 })
		local spot = at + Vector3.new(math.cos(turn) * 24, -6, math.sin(turn) * 24)
		model:PivotTo(CFrame.lookAt(spot, Vector3.new(at.X, spot.Y, at.Z)))
		model.Parent = folder
	end
	if index > 1 then
		local at, next_ = path(index - 1), path(index - 1 + 0.04)
		local frame = CFrame.lookAt(at, next_, if flat then Vector3.yAxis else Vector3.xAxis)
		for i = 1, 16 do
			local turn = i / 16 * math.pi * 2
			block(
				"Ring",
				Vector3.new(6.6, 1.6, 1.6),
				frame * CFrame.Angles(0, 0, turn) * CFrame.new(0, 17, 0),
				Color3.fromHex(zone.glow),
				Enum.Material.Neon
			).Parent = folder
		end
	end
	folder.Parent = workspace
	return folder
end

-- Flight ------------------------------------------------------------------
local function trailed(model: Model, color: Color3)
	local root = model.PrimaryPart :: BasePart
	local a, b = Instance.new("Attachment"), Instance.new("Attachment")
	a.Position, b.Position = Vector3.new(-1.3, 1, 0), Vector3.new(1.3, 1, 0)
	a.Parent, b.Parent = root, root
	local trail = Instance.new("Trail")
	trail.Attachment0, trail.Attachment1 = a, b
	trail.Color = ColorSequence.new(color)
	trail.LightEmission = 0.8
	trail.FaceCamera = true
	trail.Lifetime = 0.7
	trail.Transparency = NumberSequence.new(0.1, 1)
	trail.Parent = root
	local light = Instance.new("PointLight")
	light.Color = color
	light.Range = 26
	light.Brightness = 2
	light.Parent = root
end
-- A tail of light along the way behind the object, thick in front, thin at the
-- end, with a bright core. Returns what moves it.
local function comet(folder: Folder, color: Color3, path: (number) -> Vector3): (number, number) -> ()
	local parts = {}
	for i = 1, 24 do
		local core = i > 12
		local part = block("Tail", Vector3.new(1, 1, 1), CFrame.new(), if core then color:Lerp(Color3.new(1, 1, 1), 0.75) else color, Enum.Material.Neon)
		part.Transparency = if core then 0.05 else 0.35
		part.Parent = folder
		parts[i] = part
	end
	return function(progress: number, wide: number)
		local speed = math.max(1, (path(progress + 0.02) - path(progress)).Magnitude / 0.02)
		for i, part in parts do
			local n = (i - 1) % 12
			local a, b = path(math.max(0, progress - n * 3.2 / speed)), path(math.max(0, progress - (n + 1) * 3.2 / speed))
			local long = (a - b).Magnitude
			local w = wide * (1 - n / 12) * (if i > 12 then 0.45 else 1)
			part.Size = Vector3.new(w, w, long + 0.4)
			if long > 0.05 then
				part.CFrame = CFrame.lookAt(a:Lerp(b, 0.5), b)
			end
		end
	end
end
local function watch(data: any)
	-- Somebody else's launch: a quick streak into the distance.
	local path = pathOf(data.pad)
	local model = S.models:Make(S.cfg.object, {})
	trailed(model, Color3.fromHex(data.color))
	model.Parent = workspace
	local begin = os.clock()
	local link: RBXScriptConnection
	link = RunService.PreRender:Connect(function()
		local t = (os.clock() - begin) / 2.4
		if t >= 1 then
			link:Disconnect()
			model:Destroy()
			return
		end
		model:PivotTo(CFrame.new(path(t * math.min(2, data.progress))) * CFrame.Angles(t * 14, 0, 0))
	end)
end
local flying = false
-- Only the shape of a find, black with a bright edge.
local function outline(model: Model, on: boolean)
	local edge = model:FindFirstChildOfClass("Highlight")
	if on and not edge then
		local h = Instance.new("Highlight")
		h.FillColor = Color3.new(0, 0, 0)
		h.FillTransparency = 0
		h.OutlineColor = Color3.new(1, 1, 1)
		h.OutlineTransparency = 0
		h.DepthMode = Enum.HighlightDepthMode.Occluded
		h.Parent = model
	elseif edge and not on then
		edge:Destroy()
	end
end
local function plate(find: any, model: Model, parent: Instance): TextLabel
	local tag = Instance.new("BillboardGui")
	tag.Name = "Chance"
	tag.Size = UDim2.fromScale(7, 2.2)
	tag.StudsOffset = Vector3.new(0, 7.4, 0)
	tag.AlwaysOnTop = true
	tag.Adornee = model.PrimaryPart :: BasePart
	local l = Instance.new("TextLabel")
	l.Size = UDim2.fromScale(1, 1)
	l.BackgroundTransparency = 1
	S.style:Loose(l, "title")
	l.TextScaled = true
	l.TextColor3 = Color3.fromHex(S.tiers[find.tier].color)
	l.Text = `???\n1 in {S.short(find.odds)}`
	l.Parent = tag
	tag.Parent = parent
	return l
end
local function called(find: any): string
	return (if find.coat then find.coat .. " " else "") .. find.name
end
-- Height over the feet and width, roughly.
local function bounds(model: Model): (number, number)
	local root = (model.PrimaryPart :: BasePart).Position
	local tall, wide = 0, 0
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= model.PrimaryPart then
			local off = part.Position - root
			tall = math.max(tall, off.Y + part.Size.Y / 2)
			wide = math.max(wide, (math.abs(off.X) + part.Size.X / 2) * 2)
		end
	end
	return tall, wide
end
-- The rarest one names the moment.
local function best(list: { any }): any
	local top = list[1]
	for _, find in list do
		if find.odds > top.odds then
			top = find
		end
	end
	return top
end
local function strongest(list: { any }): number
	local grade = 1
	for _, find in list do
		local own: number = S.show:Grade(find.odds, find.tier)
		grade = if own > grade then own else grade
	end
	return grade
end
local function reveal(data: any, spot: CFrame, camera: Camera, folder: Folder, sets: { [number]: Folder }, landed: boolean)
	local list = data.finds
	local at = spot.Position
	-- Nothing stands between the camera and the finds.
	for _, set in sets do
		for _, node in set:GetChildren() do
			if not landed and node:IsA("PVInstance") and node.Name ~= "Land" and (node:GetPivot().Position - at).Magnitude < 26 + #list * 8 then
				node:Destroy()
			end
		end
	end
	ui.zone.Text = ""
	local top = best(list)
	local grade = strongest(list)
	local tier = S.tiers[top.tier]
	local color = Color3.fromHex(tier.color)
	if #list == 1 and S.scenes and S.scenes:For("find", tier.name) then
		-- This game has its own way to show what somebody found.
		ui.card.Visible = false
		if S.scenes:Watch("find", { name = tier.name, text = called(top), odds = `1 in {S.short(top.odds)}`, model = top.model, coat = top.coat, strength = grade, stage = spot * CFrame.new(0, -2.2, 0) * CFrame.Angles(0, math.pi, 0), keep = true }) then
			return
		end
	end
	local shown: { { model: Model, side: number, tag: TextLabel? } } = {}
	local tall: number = 0
	local wide: number = 0
	for _, find in list do
		-- Rare ones are giants and stand there like giants.
		local size = (1.4 + 0.1 * strongest({ find })) * (if #list > 1 then 0.8 else 1)
		local model = S.models:Make(find.model, { coat = find.coat, scale = size })
		model.Name = "Reveal"
		model.Parent = folder
		local high, broad = bounds(model)
		tall = math.max(tall, high)
		wide = math.max(wide, broad)
		table.insert(shown, { model = model, side = 0, tag = if #list > 1 then plate(find, model, folder) else nil })
	end
	local gap = math.max(9, wide * 0.95)
	for i, s in shown do
		s.side = (i - (#list + 1) / 2) * gap
	end
	-- Words stand over the find, not on its face.
	ui.grade.Position = UDim2.fromScale(0.5, 0.21)
	local wait_: number = S.cfg.suspense + (if S.cfg.suspense > 0 then S.show:Wait(grade) else 0)
	local stay: number = S.rules.reveal + S.show:Hold(grade)
	local hidden = wait_ > 0
	-- The feet, 2.2 studs under the middle of a flying thing.
	local foot = spot * CFrame.new(0, -2.2, 0)
	local function light(value: number, seconds: number)
		TweenService:Create(Lighting, TweenInfo.new(seconds), { ExposureCompensation = value }):Play()
	end
	if hidden then
		-- Everything around turns dark, only the outlines stay. At a place the
		-- light goes down instead, its own surroundings are the picture.
		if landed then
			light(S.light - S.show:Dark(grade), 0.35)
		else
			local wall = block("Backdrop", Vector3.new(420, 420, 1), spot * CFrame.new(0, 0, -24), S.zoneColor(data.zone), Enum.Material.SmoothPlastic)
			wall.Parent = folder
		end
		for _, s in shown do
			outline(s.model, true)
		end
		S.show:Charge(folder, foot, color, grade, wait_)
	end
	local function present()
		hidden = false
		if landed then
			light(S.light, 0.2)
		end
		for i, s in shown do
			outline(s.model, false)
			if s.tag then
				s.tag.Text = `{called(list[i])}\n1 in {S.short(list[i].odds)}`
			end
		end
		S.show:Burst(folder, foot, color, grade, top.odds, stay)
		if S.feel then
			S.feel:Cue(if grade >= 3 or top.coat then "finish" else "reward", at)
		end
		ui.name.Text = called(top)
		ui.count.Text = ""
		pop(ui.card)
	end
	ui.card.Visible = true
	ui.edge.Color = color
	ui.name.TextColor3 = color
	ui.name.Text = "???"
	ui.odds.Text = `{tier.name}   1 in {S.short(top.odds)}`
	pop(ui.card)
	if not hidden then
		present()
	elseif S.feel then
		S.feel:Cue("gate", at)
	end
	local begin = os.clock()
	local far = math.max(17, tall * 1.55 + 6, (wide + (#list - 1) * gap) * 0.9 + 6)
	while os.clock() - begin < stay + wait_ - 0.3 and flying do
		local t = os.clock() - begin
		if hidden and t >= wait_ then
			present()
		end
		local free = if hidden then 0 else t - wait_
		-- It comes closer while the tension grows and is thrown back by the burst.
		local near = if hidden then 1.12 - 0.3 * (t / wait_) else 1 + 0.16 * math.exp(-free * 5)
		local around = if S.calm then 0 else math.sin(free * 0.7) * 0.16 * math.min(grade, 4) / 2
		local low = foot * CFrame.Angles(0, around, 0)
		camera.FieldOfView = 60 + (if hidden then -6 * (t / wait_) else 10 * math.exp(-free * 6))
		camera.CFrame = CFrame.lookAt(low * Vector3.new(0, 2.5 + tall * 0.42, far * near), foot.Position + Vector3.new(0, tall * 0.47 + 0.4, 0)) * S.show:Shaken()
		for i, s in shown do
			-- Outlines tremble, more and more, until they show themselves.
			local shiver = if hidden then math.sin(t * 34 + i) * 0.05 * (t / wait_) else 0
			local hop = if hidden then 0 else math.abs(math.sin(free * 5 + i)) * 0.8 * math.exp(-free * (if grade >= 3 then 1.6 else 0))
			local turn = if hidden then math.pi + 0.35 else math.pi + math.sin(free * 1.8 + i) * (if grade >= 3 then 0.35 else 0.7)
			s.model:PivotTo(foot * CFrame.new(s.side, hop, 0) * CFrame.Angles(0, turn, shiver))
		end
		RunService.PreRender:Wait()
	end
	S.show:Clear()
end
-- ground, two bounces, dust. Returns where the find stands, the camera behind.
local function touchdown(model: Model, from: Vector3, ground: CFrame, place: any, camera: Camera, color: Color3, grade: number): CFrame
	local spot = ground * CFrame.new(place.land[1], 0, place.land[2])
	local goal = spot.Position + Vector3.new(0, 2, 0)
	local top = math.max(from.Y, goal.Y) + 20
	local view = camera.CFrame
	local seat = CFrame.lookAt(spot * Vector3.new(0, 13, -34), goal + Vector3.new(0, 6, 0))
	local begin, down = os.clock(), S.rules.landing * 0.6
	local ring: BasePart? = nil
	while flying do
		local t = (os.clock() - begin) / down
		local free = math.clamp(t, 0, 1)
		local at = from:Lerp(goal, free)
		local arc = 4 * free * (1 - free) * (top - math.max(from.Y, goal.Y))
		if t < 1 then
			at += Vector3.new(0, arc, 0)
		else
			at += Vector3.new(0, math.abs(math.sin((t - 1) * 9)) * 4 * math.max(0, 1 - (t - 1) * 1.6), 0)
			if not ring then
				ring = model.PrimaryPart
				-- How hard it hits tells already what is inside.
				S.show:Impact(model.Parent :: Instance, spot, color, grade, { Color3.fromHex(place.color), Color3.fromHex(place.under) })
				if S.feel then
					S.feel:Cue("gate", goal)
				end
			end
		end
		model:PivotTo(CFrame.new(at) * CFrame.Angles(if t < 1 then t * 9 else 0, t * 2, 0))
		camera.CFrame = view:Lerp(seat, 1 - (1 - free) ^ 3) * S.show:Shaken()
		if os.clock() - begin >= S.rules.landing then
			break
		end
		RunService.PreRender:Wait()
	end
	return CFrame.lookAlong(spot.Position + Vector3.new(0, 2.2, 0), -ground.LookVector)
end
local function fly(data: any)
	if flying then
		return
	end
	flying = true
	meter = nil
	S.metering = false
	ui.bar.Visible, ui.tap.Visible = false, false
	ui.tip.Text = ""
	ContextActionService:UnbindAction("Release")
	local camera = workspace.CurrentCamera :: Camera
	local kind, view, fov = camera.CameraType, camera.CFrame, camera.FieldOfView
	local folder = Instance.new("Folder")
	folder.Name = "Flight"
	folder.Parent = workspace
	local sets: { [number]: Folder } = {}
	local path = pathOf(data.pad)
	local calm = GuiService.ReducedMotionEnabled
	local model = S.models:Make(S.cfg.object, { scale = 1.6 })
	trailed(model, Color3.fromHex(data.color))
	local tail = comet(folder, Color3.fromHex(data.color), path)
	model.Parent = folder
	remember()
	S.light = Lighting.ExposureCompensation
	others(false)
	player:SetAttribute("Flying", true)
	ui.grade.Text = string.upper(data.grade)
	ui.grade.TextColor3 = Color3.fromHex(if data.grade == "Perfect" then "ffc83d" elseif data.grade == "Great" then "a6ff4d" else "ffffff")
	pop(ui.grade)
	if S.feel then
		S.feel:Cue(if data.grade == "Perfect" then "lap" elseif data.grade == "Great" then "gate" else "step", data.pad.Position)
	end
	local ok, message = pcall(function()
		-- The body throws first, then the camera leaves with the object.
		local ahead = data.pad.CFrame.LookVector
		local stand = data.pad.Position
		camera.CameraType = Enum.CameraType.Scriptable
		local begin = os.clock()
		while os.clock() - begin < 0.35 do
			camera.CFrame = CFrame.lookAt(stand + ahead * 9 + Vector3.new(5, 5, 0), stand + Vector3.new(0, 5, 0))
			model:PivotTo(CFrame.new(stand + Vector3.new(0, 7, 0)))
			RunService.PreRender:Wait()
		end
		begin = os.clock()
		local inside = 0
		local length = data.seconds - 0.35
		local flat = S.cfg.way == "across"
		local level = Vector3.new(ahead.X, 0, ahead.Z).Unit
		while true do
			local t = (os.clock() - begin) / length
			local progress = data.progress * S.rules.ease(t)
			local at = path(progress)
			local index = math.clamp(math.floor(progress) + 1, 1, #S.zones)
			if index ~= inside then
				inside = index
				mood(S.zones[index], if calm then 1 else 0.5)
				ui.zone.Text = S.zones[index].name
				ui.zone.TextColor3 = Color3.fromHex(S.zones[index].glow)
				pop(ui.zone)
				if index > 1 and S.feel then
					S.feel:Cue("gate", at)
				end
				-- The next zone is ready before the camera gets there.
				for i = index, math.min(#S.zones, index + 1) do
					sets[i] = sets[i] or fill(i, path, level)
				end
				for i, set in sets do
					if i < index - 1 then
						set:Destroy()
						sets[i] = nil
					end
				end
			end
			if t > 0.12 then
				ui.grade.Text = ""
			end
			ui.count.Text = S.rules.distance(S.rules.metres(S.zones, progress))
			local rush = 1 - math.clamp(t, 0, 1)
			tail(progress, 2.2 + 1.2 * rush)
			model:PivotTo(CFrame.new(at) * CFrame.Angles(os.clock() * (4 + 10 * rush), os.clock() * 3, 0))
			local turn = if calm then 0.6 else 0.6 + progress * 0.55
			local eye = if flat
				then at - ahead * (21 + 7 * rush) + Vector3.new(math.sin(turn) * 7, 8, 0)
				else at + Vector3.new(math.sin(turn) * 21, (if S.cfg.way == "up" then -7 else 9) * rush, math.cos(turn) * 21)
			local focus = at + (path(progress + 0.02) - at).Unit * 5
			if S.zones[index].place and not flat then
				-- From the open side, so the places pass by behind the object.
				local side = Vector3.new(-level.Z, 0, level.X)
				eye = at - level * (22 + 8 * rush) + side * (6 + math.sin(progress * 1.7) * 9) + Vector3.new(0, 5 - 10 * rush, 0)
				focus = at + level * 24 + Vector3.new(0, 2 + 12 * rush, 0)
			end
			camera.CFrame = CFrame.lookAt(eye, focus)
			camera.FieldOfView = if calm then 70 else 70 + 18 * rush
			if t >= 1 then
				break
			end
			RunService.PreRender:Wait()
		end
		camera.FieldOfView = 60
		local final = math.clamp(math.floor(data.progress) + 1, 1, #S.zones)
		local ground = stop(final, path, level)
		local spot = CFrame.new(path(data.progress))
		if ground then
			local top = best(data.finds)
			-- What hangs above would stand between this place and the light.
			for i, set in sets do
				if i > final then
					set:Destroy()
					sets[i] = nil
				end
			end
			spot = touchdown(model, path(data.progress), ground, S.zones[final].place, camera, Color3.fromHex(S.tiers[top.tier].color), S.show:Grade(top.odds, top.tier))
		end
		model:Destroy()
		reveal(data, spot, camera, folder, sets, ground ~= nil)
	end)
	S.show:Clear()
	Lighting.ExposureCompensation = S.light
	folder:Destroy()
	for _, set in sets do
		set:Destroy()
	end
	camera.FieldOfView = fov
	camera.CFrame = view
	camera.CameraType = if kind == Enum.CameraType.Scriptable then Enum.CameraType.Custom else kind
	restore()
	others(true)
	S.showControls()
	ui.grade.Position = UDim2.fromScale(0.5, 0.42)
	ui.card.Visible = false
	ui.grade.Text, ui.zone.Text, ui.count.Text = "", "", ""
	player:SetAttribute("Flying", nil)
	flying = false
	S.Flights += 1
	if not ok then
		warn("[player/launch] flight ended early: " .. tostring(message))
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	S.rules = ctx.shared["player/launch"]
	S.tiers = ctx.shared["economy/collection"].tiers
	S.zones = ctx.world.site.zones
	-- The night of a zone, for the moment before a find shows itself.
	S.zoneColor = function(index: number): Color3
		return Color3.fromHex(S.zones[index].sky):Lerp(Color3.fromHex("0b0716"), 0.8)
	end
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	S.dock = ctx.systems["ui/dock"]
	S.icons = ctx.systems["ui/icon"]
	S.net = ctx.systems["core/net"]
	S.show = ctx.systems["fx/spectacle"]
	S.scenes = ctx.systems["fx/scenes"]
	S.calm = GuiService.ReducedMotionEnabled
	S.models = ctx.systems["world/models"]
	S.feel = ctx.systems["fx/feel"]
	S.pens = ctx.systems["economy/collection"]
	S.kinds = S.pens.cfg and S.pens.cfg.kinds or {}
	S.Flights = 0
	screen()
	S.net.Message:Connect(function(topic, data)
		if topic == "meter" then
			start(data)
		elseif topic == "flight" and data.pad then
			if data.who == player.UserId then
				fly(data)
			else
				watch(data)
			end
		end
	end)
	ui.tap.Activated:Connect(release)
end
function S:Start()
	RunService.PreRender:Connect(function()
		local m = meter
		if m then
			local at = S.rules.marker(workspace:GetServerTimeNow() - m.start, m.period)
			ui.needle.Position = if S.cfg.meter == "tower" then UDim2.fromScale(0.5, 1 - at) else UDim2.fromScale(at, 0.5)
		end
	end)
	-- A respawn ends the show, so nobody stays stuck in the sky.
	player.CharacterAdded:Connect(function()
		flying = false
		meter = nil
	end)
end
return S
