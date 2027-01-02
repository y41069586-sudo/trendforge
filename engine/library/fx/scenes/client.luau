--!strict
-- Plays scenes: puts the cast on a stage, moves camera and light, draws effects
-- from a pool of blocks and gives everything back as it was.
local GuiService = game:GetService("GuiService")
local Lighting = game:GetService("Lighting")
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local waiting: { any } = {}
local playing = false
local skipped = false
local pool: { [string]: { Part } } = { block = {}, ball = {}, can = {} }
local folder: Folder
local lamp: PointLight
local grade: ColorCorrectionEffect
local blur: BlurEffect
local lidded = { k = 0, at = -10 }
local ui: any = {}
local last: { [string]: number } = {}
local forms = { block = Enum.PartType.Block, ball = Enum.PartType.Ball, can = Enum.PartType.Cylinder }
local lying = CFrame.Angles(0, 0, math.rad(90))

local function part(form: string, i: number): Part
	local list = pool[form]
	if not list[i] then
		local p = Instance.new("Part")
		p.Name = "Bit"
		p.Shape = forms[form]
		p.Anchored = true
		p.CanCollide, p.CanQuery, p.CanTouch, p.CastShadow = false, false, false, false
		p.TopSurface, p.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
		p.Parent = folder
		list[i] = p
	end
	return list[i]
end
local away = CFrame.new(0, -4000, 0)
local used = { block = 0, ball = 0, can = 0 }
local function draw(stage: CFrame, bits: { any })
	local count = { block = 0, ball = 0, can = 0 }
	local parts: { BasePart }, frames: { CFrame } = {}, {}
	for _, b in bits do
		count[b.form] += 1
		local p = part(b.form, count[b.form])
		local at = stage * CFrame.new(b.at[1], b.at[2], b.at[3]) * CFrame.fromOrientation(math.rad(b.turn[1]), math.rad(b.turn[2]), math.rad(b.turn[3]))
		if b.form == "can" then
			-- A cylinder of Roblox lies along x.
			p.Size, at = Vector3.new(b.size[2], b.size[1], b.size[3]), at * lying
		else
			p.Size = Vector3.new(b.size[1], b.size[2], b.size[3])
		end
		p.Color = Color3.fromHex(b.color)
		p.Transparency = b.clear
		p.Material = if b.glow then Enum.Material.Neon else Enum.Material.SmoothPlastic
		parts[#parts + 1], frames[#frames + 1] = p, at
	end
	for form, n in count do
		for i = n + 1, used[form] do
			parts[#parts + 1], frames[#frames + 1] = pool[form][i], away
		end
		used[form] = n
	end
	if #parts > 0 then
		workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
	end
end
local function me(): (BasePart?, Vector3)
	local character = player.Character
	local root = character and character.PrimaryPart
	return root, if root then root.Position - Vector3.new(0, 3, 0) else Vector3.zero
end
-- Named places are marked where the middle of a person is, three studs up. A
-- stage starts at the floor below, otherwise everybody on it hangs in the air.
local function settled(at: CFrame): CFrame
	local map = workspace:FindFirstChild("Map")
	if not map then
		return at
	end
	local rule = RaycastParams.new()
	rule.FilterType = Enum.RaycastFilterType.Include
	rule.FilterDescendantsInstances = { map }
	local hit = workspace:Raycast(at.Position + Vector3.new(0, 0.4, 0), Vector3.new(0, -4.4, 0), rule)
	return if hit then at + Vector3.new(0, hit.Position.Y - at.Y, 0) else at
end
-- Where the stage stands, its front towards the player.
local function ground(scene: any, o: any): CFrame
	local root, feet = me()
	local look = if root then root.CFrame.LookVector * Vector3.new(1, 0, 1) else Vector3.new(0, 0, -1)
	look = if look.Magnitude > 0.05 then look.Unit else Vector3.new(0, 0, -1)
	if o.stage then
		return settled(o.stage)
	elseif scene.place == "there" and o.at then
		local to = (feet - o.at) * Vector3.new(1, 0, 1)
		return CFrame.lookAlong(o.at, if to.Magnitude > 1 then to.Unit else look)
	elseif scene.place == "ahead" then
		return CFrame.lookAlong(feet + look * 14, -look)
	end
	return CFrame.lookAlong(feet, look)
end
local function others(show: boolean)
	local gui = player:FindFirstChild("PlayerGui")
	for _, node in if gui then gui:GetChildren() else {} do
		if node:IsA("ScreenGui") and node.Name ~= "Scene" and node.Name ~= "TouchGui" and not node:GetAttribute("InScenes") then
			if not show and node.Enabled then
				node:SetAttribute("BeforeScene", true)
				node.Enabled = false
			elseif show and node:GetAttribute("BeforeScene") then
				node:SetAttribute("BeforeScene", nil)
				node.Enabled = true
			end
		end
	end
end
-- Whoever stands where somebody of the cast plays is not seen meanwhile. Through
-- their own eyes nobody sees themselves or the friends waiting in the same room.
local unseen: { [BasePart | Decal]: boolean } = {}
local function aside(spots: { Vector3 }, reach: number, eye: Vector3?)
	local now: { [BasePart | Decal]: boolean } = {}
	for _, p in Players:GetPlayers() do
		local character = p.Character
		local root = character and character.PrimaryPart
		local close = root ~= nil and eye ~= nil and (p == player or (root.Position - eye).Magnitude < 26)
		for _, spot in if root then spots else {} do
			local way = (root :: BasePart).Position - spot
			close = close or math.abs(way.Y) < 9 and way.X * way.X + way.Z * way.Z < reach * reach
		end
		for _, piece in if close and character then character:GetDescendants() else {} do
			if piece:IsA("BasePart") or piece:IsA("Decal") then
				now[piece] = true
				piece.LocalTransparencyModifier = 1
			end
		end
	end
	for piece in unseen do
		if not now[piece] then
			-- What lies under a mesh in the hand stays hidden.
			piece.LocalTransparencyModifier = if piece:GetAttribute("Covered") then 1 else 0
		end
	end
	unseen = now
end
-- A thing that plays a role does not stand beside itself either.
local function doubles(at: Vector3, roles: { [string]: boolean }): { BasePart }
	local near: { [string]: Model } = {}
	for _, model in CollectionService:GetTagged("Skin") do
		local name = model:GetAttribute("Skin")
		if type(name) == "string" and roles[name] and model:IsA("Model") and model:IsDescendantOf(workspace) then
			local far = (model:GetPivot().Position - at).Magnitude
			if far < 40 and (not near[name] or far < (near[name]:GetPivot().Position - at).Magnitude) then
				near[name] = model
			end
		end
	end
	local out = {}
	for _, model in near do
		for _, twin in model:GetDescendants() do
			if twin:IsA("BasePart") and twin.LocalTransparencyModifier == 0 then
				twin.LocalTransparencyModifier = 1
				table.insert(out, twin)
			end
		end
	end
	return out
end
local function controls(on: boolean)
	-- No button of the world lies over a scene.
	game:GetService("ProximityPromptService").Enabled = on
	pcall(function()
		local module = require(player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule") :: ModuleScript) :: any
		if on then
			module:GetControls():Enable()
		else
			module:GetControls():Disable()
		end
	end)
end

type Player_ = { who: string, model: Model, rig: any, act: string, since: number, hidden: boolean }
local function run(scene: any, o: any)
	local ready = S.rules.ready(scene)
	local stage = ground(scene, o)
	local camera = workspace.CurrentCamera :: Camera
	local sees = false
	for _, c in ready.cues do
		sees = sees or c.what == "see" or c.what == "eyes"
	end
	local words = { name = tostring(o.name or ""), text = tostring(o.text or ""), odds = tostring(o.odds or "") }
	local large = math.clamp(tonumber(o.scale) or 1, 0.2, 12)
	local strength = if scene.strength > 0 then scene.strength else (o.strength or 3)
	local cast: { [string]: Player_ } = {}
	local loading = 0
	for _, c in ready.cast do
		local name = if c.model ~= "" then c.model else o.model
		if type(name) == "string" and S.models.book[name] then
			local model = S.models:Make(name, { plain = true, coat = if c.model == "" then o.coat else nil })
			model.Name = "Cast"
			model:PivotTo(away)
			model.Parent = folder
			local actor: Player_ = { who = c.who, model = model, rig = nil, act = "", since = 0, hidden = false }
			cast[c.who] = actor
			if S.figures:Has(name) then
				loading += 1
				task.spawn(function()
					local old = {}
					for _, p in model:GetChildren() do
						if p:IsA("BasePart") then
							old[#old + 1] = p
						end
					end
					local ok, rig = pcall(S.figures.Dress, S.figures, model, name, { old = old, driven = true, coat = if c.model == "" then o.coat else nil })
					actor.rig = if ok then rig else nil
					loading -= 1
				end)
			end
		end
	end
	-- Nobody waits long for a figure. Until it is there its parts play the role.
	local begin = os.clock()
	while loading > 0 and os.clock() - begin < 1.2 do
		task.wait()
	end
	local before = { kind = camera.CameraType, frame = camera.CFrame, fov = camera.FieldOfView }
	local calm = GuiService.ReducedMotionEnabled
	if sees then
		others(false)
		controls(false)
		camera.CameraType = Enum.CameraType.Scriptable
	end
	ui.gui.Enabled = true
	ui.skip.Visible = sees and scene.seconds > 2.2
	local twins: { BasePart } = {}
	if next(cast) then
		-- Whoever plays a role does not stand beside itself.
		local roles: { [string]: boolean } = {}
		for _, c in ready.cast do
			roles[if c.model ~= "" then c.model else tostring(o.model or "")] = true
		end
		twins = doubles(stage.Position, roles)
		if S.body then
			S.body:Mute(stage.Position, 16 * math.max(1, large), roles)
		end
	end
	local walls = RaycastParams.new()
	walls.FilterType = Enum.RaycastFilterType.Exclude
	walls.FilterDescendantsInstances = { folder, player.Character :: any }
	local hush = 0
	skipped = false
	begin = os.clock()
	local clock = -0.001
	while true do
		local t = math.min(os.clock() - begin, scene.seconds)
		for _, c in S.rules.heard(ready, clock, t) do
			if c.what == "say" then
				if S.speech then
					S.speech:Say(S.rules.line(c.text))
				end
			elseif S.feel then
				S.feel:Cue(c.text, (stage * CFrame.new(c.to[1] * large, c.to[2] * large, c.to[3] * large)).Position)
			end
		end
		clock = t
		local f = S.rules.grow(S.rules.at(ready, t, strength, words), large)
		local spots: { Vector3 } = {}
		for _, a in f.actors do
			local actor = cast[a.who]
			if not actor then
				continue
			end
			local at = stage * CFrame.new(a.at[1], a.at[2], a.at[3]) * CFrame.Angles(0, math.rad(a.turn), 0) * CFrame.Angles(math.rad(a.tilt), 0, math.rad(a.roll))
			if a.shown then
				table.insert(spots, at.Position)
			end
			local model = actor.model
			if actor.rig then
				if model.PrimaryPart then
					(model.PrimaryPart :: BasePart).CFrame = if a.shown then at else away
				end
				actor.rig.born = a.scale
				S.figures:Draw(actor.rig, S.figures:Posed(actor.rig, a, t))
				S.figures:Hide(actor.rig, if a.shown then 0 else 1)
			else
				model:ScaleTo(math.max(0.02, a.scale))
				model:PivotTo(if a.shown then at else away)
			end
		end
		local own = if f.own and f.eye then stage * Vector3.new(f.eye[1], f.eye[2], f.eye[3]) else nil
		aside(spots, 3.4 * math.max(1, large), own)
		S:Lids(f.lids)
		draw(stage, f.bits)
		if f.lamp then
			local holder = lamp.Parent :: BasePart
			holder.CFrame = stage * CFrame.new(f.lamp.at[1], f.lamp.at[2], f.lamp.at[3])
			lamp.Color, lamp.Brightness = Color3.fromHex(f.lamp.color), 3 * f.lamp.power
		else
			lamp.Brightness = 0
		end
		grade.Brightness = -0.42 * f.dark
		grade.Contrast = 0.12 * f.dark
		grade.TintColor = if f.tint ~= "" then Color3.new(1, 1, 1):Lerp(Color3.fromHex(f.tint), 0.55 * f.dark) else Color3.new(1, 1, 1)
		-- Bright flashes are only half as bright for whoever asks for less.
		ui.flash.BackgroundColor3 = Color3.fromHex(f.flashColor)
		ui.flash.BackgroundTransparency = 1 - math.min(0.9, f.flash) * (if calm then 0.25 else 0.85)
		for i, label in ui.words do
			local w = f.words[i]
			label.Visible = w ~= nil
			if w then
				label.Text = S.style:Words(w.text)
				label.TextColor3 = Color3.fromHex(w.color)
				label.Position = UDim2.fromScale(0.5, if w.place == "top" then 0.17 elseif w.place == "small" then 0.29 elseif S.speech then 0.66 else 0.86)
				local big = if w.place == "top" then 0.14 else 0.09
				label.Size = UDim2.fromScale(0.9, big)
				ui.pops[i].Scale = math.clamp(w.k, 0.01, 1.3)
			end
		end
		if sees and f.eye and f.look then
			local eye, look = stage * Vector3.new(f.eye[1], f.eye[2], f.eye[3]), stage * Vector3.new(f.look[1], f.look[2], f.look[3])
			local hit = not f.own and workspace:Raycast(look, eye - look, walls)
			local closer = hit and S.rules.nearer((hit.Position - look).Magnitude)
			if hit and closer then
				-- No wall stands in the picture.
				eye = look + (hit.Position - look) * closer
			end
			local goal = CFrame.lookAt(eye, look) * CFrame.Angles(0, 0, math.rad(-f.lean))
			local share = if calm then 1 else f.share
			local left = scene.seconds - t
			-- From another place of the map nobody flies home, the picture cuts.
			if left < 0.35 and not calm and not f.own and (goal.Position - before.frame.Position).Magnitude < 70 then
				share = math.min(share, left / 0.35)
			end
			if not calm and f.shake > 0 then
				hush += 1
				goal *= CFrame.Angles(math.sin(hush * 2.1) * 0.012 * f.shake, math.cos(hush * 2.7) * 0.012 * f.shake, math.sin(hush * 1.7) * 0.008 * f.shake)
			end
			camera.CFrame = before.frame:Lerp(goal, share)
			camera.FieldOfView = before.fov + (f.fov - before.fov) * share
		end
		if t >= scene.seconds or skipped then
			break
		end
		RunService.PreRender:Wait()
	end
	for _, actor in cast do
		S.figures:Drop(actor.model)
		actor.model:Destroy()
	end
	for _, twin in twins do
		twin.LocalTransparencyModifier = if twin:GetAttribute("Covered") then 1 else 0
	end
	S:Clear()
	if sees then
		camera.CameraType = if before.kind == Enum.CameraType.Scriptable and not o.keep then Enum.CameraType.Custom else before.kind
		camera.FieldOfView = before.fov
		controls(true)
		others(true)
	end
end
-- Two lids with a soft edge, and a blurred view while they are heavy.
function S:Lids(k: number)
	for i, lid in ui.lids do
		lid.Visible = k > 0.01
		-- They grow in from the edge, so nothing ever hangs outside of the screen.
		local high = 0.72 * math.clamp(k, 0, 1)
		lid.Size = UDim2.fromScale(1, high)
		lid.Position = UDim2.fromScale(0, if i == 1 then 0 else 1 - high)
	end
	-- Eyes get used to it: only just after they moved everything is soft.
	if math.abs(k - lidded.k) > 0.002 then
		lidded.k, lidded.at = k, os.clock()
	end
	blur.Size = 26 * k * math.clamp(1.6 - (os.clock() - lidded.at), 0, 1)
end
function S:Clear()
	S:Lids(0)
	draw(CFrame.identity, {})
	aside({}, 0)
	lamp.Brightness = 0
	grade.Brightness, grade.Contrast, grade.TintColor = 0, 0, Color3.new(1, 1, 1)
	ui.flash.BackgroundTransparency = 1
	ui.gui.Enabled = false
	if S.body then
		S.body:Mute(nil, 0)
	end
end
-- Is there a scene for this? Whoever shows something otherwise asks first.
function S:For(on: string, name: string?): any
	return S.rules.choose(S.cfg.scenes, on, name or "")
end
-- Plays and returns when it is over. false if there is no scene or one runs.
function S:Watch(name: string, o: any?): boolean
	local more = o or {}
	local scene = S.rules.choose(S.cfg.scenes, name, tostring(more.name or ""))
	if not scene or playing then
		return false
	end
	playing = true
	player:SetAttribute("Watching", scene.name)
	local ok, why = pcall(run, scene, more)
	if not ok then
		warn(`[fx/scenes] {scene.name} ended early: {why}`)
		S:Clear()
		others(true)
		controls(true)
		local camera = workspace.CurrentCamera
		if camera and not more.keep then
			camera.CameraType = Enum.CameraType.Custom
		end
	end
	player:SetAttribute("Watching", nil)
	playing = false
	S.Count += 1
	return ok
end
-- Plays now or right after the one that runs. Only one may wait.
function S:Play(name: string, o: any?): boolean
	local more = o or {}
	local scene = S.rules.choose(S.cfg.scenes, name, tostring(more.name or ""))
	local now = os.clock()
	if not scene or scene.every > 0 and last[scene.name] and now - last[scene.name] < scene.every then
		return false
	end
	last[scene.name] = now
	if playing or player:GetAttribute("Flying") then
		waiting = { { name = name, more = more, at = now } }
		return true
	end
	task.spawn(function()
		S:Watch(name, more)
	end)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["fx/scenes"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.figures = ctx.systems["world/figures"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.body = ctx.systems["npc/body"]
	S.speech = ctx.systems["audio/voice"]
	S.Count = 0
	if #cfg.scenes == 0 then
		return
	end
	folder = Instance.new("Folder")
	folder.Name = "Scene"
	folder.Parent = workspace
	local holder = Instance.new("Part")
	holder.Name = "Lamp"
	holder.Anchored = true
	holder.CanCollide, holder.CanQuery, holder.CanTouch = false, false, false
	holder.Transparency, holder.Size = 1, Vector3.new(0.2, 0.2, 0.2)
	holder.Parent = folder
	lamp = Instance.new("PointLight")
	lamp.Range, lamp.Brightness = 38, 0
	lamp.Parent = holder
	grade = Instance.new("ColorCorrectionEffect")
	grade.Name = "SceneLight"
	grade.Parent = Lighting
	local gui = Instance.new("ScreenGui")
	gui.Name = "Scene"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.DisplayOrder = 55
	gui.IgnoreGuiInset = true
	gui.ResetOnSpawn = false
	gui.Enabled = false
	local flash = Instance.new("Frame")
	flash.Name = "Flash"
	flash.Size = UDim2.fromScale(1, 1)
	flash.BorderSizePixel, flash.BackgroundTransparency = 0, 1
	flash.Parent = gui
	blur = Instance.new("BlurEffect")
	blur.Name = "SceneBlur"
	blur.Size = 0
	blur.Parent = Lighting
	local lids = {}
	for i = 1, 2 do
		local lid = Instance.new("Frame")
		lid.Name = "Lid" .. i
		lid.Size = UDim2.fromScale(1, 0.72)
		lid.BackgroundColor3 = Color3.fromRGB(9, 5, 5)
		lid.BorderSizePixel = 0
		lid.Visible = false
		local edge = Instance.new("UIGradient")
		edge.Rotation = if i == 1 then 90 else -90
		edge.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(0.72, 0), NumberSequenceKeypoint.new(1, 1) })
		edge.Parent = lid
		lid.Parent = gui
		lids[i] = lid
	end
	local labels, pops = {}, {}
	for i = 1, 3 do
		local label = Instance.new("TextLabel")
		label.Name = "Words" .. i
		label.AnchorPoint = Vector2.new(0.5, 0.5)
		label.BackgroundTransparency = 1
		label.Text = ""
		label.Visible = false
		S.style:Loose(label, "title")
		label.TextScaled = true
		label.Parent = gui
		label.Size = UDim2.fromScale(0.9, 0.09)
		local pop = Instance.new("UIScale")
		pop.Parent = label
		labels[i], pops[i] = label, pop
	end
	local skip = Instance.new("TextButton")
	skip.Name = "Skip"
	skip.AnchorPoint = Vector2.new(1, 0)
	skip.Position = UDim2.new(1, -24, 0, 24)
	skip.Size = UDim2.fromOffset(110, 40)
	skip.TextSize = 18
	skip.Text = "Skip"
	skip.Modal = true
	S.style:Button(skip, false)
	skip.Activated:Connect(function()
		skipped = true
		if S.speech then
			S.speech:Hush()
		end
	end)
	skip.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	ui = { gui = gui, flash = flash, lids = lids, words = labels, pops = pops, skip = skip }
	S.net.Message:Connect(function(topic, data)
		if topic == "scene" and type(data) == "table" then
			S:Play(data.scene, data)
		end
	end)
end
function S:Start()
	if #S.cfg.scenes == 0 then
		return
	end
	while true do
		task.wait(0.15)
		local next_ = waiting[1]
		if next_ and not playing and not player:GetAttribute("Flying") then
			waiting = {}
			-- What is long over needs no scene any more.
			if os.clock() - next_.at < 12 then
				S:Watch(next_.name, next_.more)
			end
		end
	end
end
return S
