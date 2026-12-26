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
	bar.Position = UDim2.fromScale(0.5, 0.66)
	bar.Size = UDim2.new(0.5, 0, 0, 34)
	S.style:Panel(bar, "main")
	bar.Visible = false
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(460, 34)
	limit.Parent = bar
	-- Field colors follow the grades of the shared rules.
	local tones = { Weak = "58636f", Good = "3f9ee8", Great = "8ce04a", Perfect = "ffc83d" }
	for i, g in S.rules.grades do
		local last = if i == 1 then 1 else S.rules.grades[i - 1].from
		local field = Instance.new("Frame")
		field.Name = g.name
		field.Position = UDim2.new(g.from, 4, 0, 4)
		field.Size = UDim2.new(last - g.from, -8 + 4, 1, -8)
		field.BackgroundColor3 = Color3.fromHex(tones[g.name])
		field.BorderSizePixel = 0
		field.Parent = bar
	end
	local needle = Instance.new("Frame")
	needle.Name = "Needle"
	needle.AnchorPoint = Vector2.new(0.5, 0.5)
	needle.Position = UDim2.fromScale(0, 0.5)
	needle.Size = UDim2.fromOffset(8, 46)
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
end
local function pop(node: GuiObject)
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
	return function(progress: number): Vector3
		local far = progress * band
		local sway = side * math.sin(progress * 2.3) * 14 * math.min(1, progress * 2)
		if way == "up" then
			return from + Vector3.new(0, far, 0) + sway
		elseif way == "down" then
			return from + Vector3.new(0, -far, 0) + sway
		end
		-- Over hills and roofs before the first zone opens.
		return from + ahead * far * 1.25 + Vector3.new(0, 92 * math.min(1, progress * 2.6) + math.sin(progress * 5) * 6, 0) + sway
	end
end
local function fill(index: number, path: (number) -> Vector3): Folder
	local zone = S.zones[index]
	local folder = Instance.new("Folder")
	folder.Name = "Zone" .. index
	local seed = Random.new(index * 77)
	local flat = S.cfg.way == "across"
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
	local count = if flat then 11 else 18
	for i = 1, count do
		local at = path(index - 1 + (i - 0.5) / count + if index == 1 then 0.12 else 0)
		local turn = i * 2.4 + seed:NextNumber(-0.4, 0.4)
		local far = if flat then seed:NextNumber(34, 78) else seed:NextNumber(26, 66)
		local offset = if flat
			then Vector3.new(math.cos(turn) * far, seed:NextNumber(-34, -14), math.sin(turn) * far)
			else Vector3.new(math.cos(turn) * far, seed:NextNumber(-8, 8), math.sin(turn) * far)
		local key = zone.scenery[(i - 1) % #zone.scenery + 1]
		local model = S.models:Make(key, { scale = seed:NextNumber(0.7, 1.35) * (if land then 1.7 else 1) })
		if land then
			offset = Vector3.new(offset.X, land - at.Y, offset.Z)
		end
		model:PivotTo(CFrame.new(at + offset) * CFrame.Angles(0, turn, 0))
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
		if kind.zone == index then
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
		local at, ahead = path(index - 1), path(index - 1 + 0.04)
		local frame = CFrame.lookAt(at, ahead, if flat then Vector3.yAxis else Vector3.xAxis)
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
local function reveal(data: any, at: Vector3, camera: Camera, folder: Folder, sets: { [number]: Folder })
	-- Nothing stands between the camera and the find.
	for _, set in sets do
		for _, node in set:GetChildren() do
			if node:IsA("PVInstance") and node.Name ~= "Land" and (node:GetPivot().Position - at).Magnitude < 34 then
				node:Destroy()
			end
		end
	end
	ui.zone.Text = ""
	local tier = S.tiers[data.tier]
	local color = Color3.fromHex(tier.color)
	local find = S.models:Make(data.model, { coat = data.coat, scale = 1.5 })
	find.Name = "Reveal"
	find.Parent = folder
	-- Light rays turn slowly behind the find.
	local rays: { Part } = {}
	for i = 1, 9 do
		local ray = block("Ray", Vector3.new(1.6, 34, 0.3), CFrame.new(at), color, Enum.Material.Neon)
		ray.Transparency = 0.45
		ray.Parent = folder
		rays[i] = ray
	end
	if S.feel then
		S.feel:Cue(if data.tier >= 3 or data.coat then "finish" else "reward", at)
	end
	ui.card.Visible = true
	pop(ui.card)
	ui.edge.Color = color
	ui.name.Text = (if data.coat then data.coat .. " " else "") .. data.name
	ui.name.TextColor3 = color
	ui.odds.Text = `{tier.name}   1 in {data.odds}`
	ui.grade.Text = if data.tier == 4 then "LEGENDARY" elseif data.coat then string.upper(data.coat) else ""
	ui.grade.TextColor3 = color
	if ui.grade.Text ~= "" then
		pop(ui.grade)
	end
	local begin = os.clock()
	while os.clock() - begin < S.rules.reveal - 0.3 and flying do
		local t = os.clock() - begin
		local grow = 1 - (1 - math.min(1, t * 3)) ^ 3
		local eye = at + Vector3.new(0, 4, 15 - grow * 2)
		camera.CFrame = CFrame.lookAt(eye, at + Vector3.new(0, 1.4, 0))
		find:PivotTo(CFrame.new(at - Vector3.new(0, 2.2 - math.abs(math.sin(t * 5)) * 0.8, 0)) * CFrame.Angles(0, math.pi + math.sin(t * 2.2) * 0.7, 0))
		for i, ray in rays do
			ray.CFrame = CFrame.new(at + Vector3.new(0, 1, -7)) * CFrame.Angles(0, 0, i / 9 * math.pi + t * 0.5)
		end
		RunService.PreRender:Wait()
	end
end
local function fly(data: any)
	if flying then
		return
	end
	flying = true
	meter = nil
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
	local model = S.models:Make(S.cfg.object, { scale = 1.25 })
	trailed(model, Color3.fromHex(data.color))
	model.Parent = folder
	remember()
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
					sets[i] = sets[i] or fill(i, path)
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
			model:PivotTo(CFrame.new(at) * CFrame.Angles(os.clock() * (4 + 10 * rush), os.clock() * 3, 0))
			local turn = if calm then 0.6 else 0.6 + progress * 0.55
			local eye = if flat
				then at - ahead * (21 + 7 * rush) + Vector3.new(math.sin(turn) * 7, 8, 0)
				else at + Vector3.new(math.sin(turn) * 21, (if S.cfg.way == "up" then -7 else 9) * rush, math.cos(turn) * 21)
			camera.CFrame = CFrame.lookAt(eye, at + (path(progress + 0.02) - at).Unit * 5)
			camera.FieldOfView = if calm then 70 else 70 + 18 * rush
			if t >= 1 then
				break
			end
			RunService.PreRender:Wait()
		end
		camera.FieldOfView = 60
		model:Destroy()
		reveal(data, path(data.progress), camera, folder, sets)
	end)
	folder:Destroy()
	for _, set in sets do
		set:Destroy()
	end
	camera.FieldOfView = fov
	camera.CFrame = view
	camera.CameraType = if kind == Enum.CameraType.Scriptable then Enum.CameraType.Custom else kind
	restore()
	others(true)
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
	S.net = ctx.systems["core/net"]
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
			ui.needle.Position = UDim2.fromScale(S.rules.marker(workspace:GetServerTimeNow() - m.start, m.period), 0.5)
		end
	end)
	-- A respawn ends the show, so nobody stays stuck in the sky.
	player.CharacterAdded:Connect(function()
		flying = false
		meter = nil
	end)
end
return S
