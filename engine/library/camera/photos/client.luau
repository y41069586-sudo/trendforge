--!strict
-- The camera one holds up, and the last seconds again.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local CollectionService = game:GetService("CollectionService")
local player = Players.LocalPlayer
local S = {} :: any
type Frame_ = { at: number, poses: { [BasePart]: CFrame } }
local frames: { Frame_ } = {}
local replay: any = nil
local mode: any = nil
local gui: ScreenGui? = nil
local picture: string? = nil
local looks = {
	{ tint = Color3.new(1, 1, 1), saturation = 0, contrast = 0, brightness = 0 },
	{ tint = Color3.fromRGB(255, 226, 190), saturation = 0.15, contrast = 0.1, brightness = 0.02 },
	{ tint = Color3.fromRGB(196, 222, 255), saturation = -0.1, contrast = 0.12, brightness = 0 },
	{ tint = Color3.new(1, 1, 1), saturation = -1, contrast = 0.2, brightness = 0 },
	{ tint = Color3.fromRGB(232, 205, 160), saturation = -0.6, contrast = 0.05, brightness = 0.05 },
}
local function camera(): Camera
	return workspace.CurrentCamera :: Camera
end
local function button(parent: Instance, name: string, text: string, order: number, main: boolean, fn: (TextButton) -> ()): TextButton
	local one = Instance.new("TextButton")
	one.Name = name
	one.LayoutOrder = order
	one.Size = UDim2.fromOffset(if #text < 3 then 40 else 84, 38)
	one.Text = S.style:Words(text)
	one.TextSize = 14
	one.Parent = parent
	S.style:Button(one, main)
	one.Activated:Connect(function()
		fn(one)
	end)
	return one
end
local function row(parent: Instance, name: string, y: UDim2): Frame
	local line = Instance.new("Frame")
	line.Name = name
	line.BackgroundTransparency = 1
	line.AnchorPoint = Vector2.new(0.5, 1)
	line.Position = y
	line.Size = UDim2.new(1, -20, 0, 42)
	line.Parent = parent
	local list = Instance.new("UIListLayout")
	list.FillDirection = Enum.FillDirection.Horizontal
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Padding = UDim.new(0, 8)
	list.Parent = line
	return line
end
local function preview()
	local g, id = gui, picture
	if not g or not id then
		return
	end
	local old = g:FindFirstChild("Print")
	if old then
		old:Destroy()
	end
	local card = Instance.new("Frame")
	card.Name = "Print"
	card.AnchorPoint = Vector2.new(0.5, 0.5)
	card.Position = UDim2.fromScale(0.5, 0.42)
	card.Size = UDim2.fromScale(0.5, 0.6)
	card.Parent = g
	S.style:Panel(card, "window")
	local view = Instance.new("ImageLabel")
	view.Name = "Picture"
	view.BackgroundTransparency = 1
	view.Image = id
	view.ScaleType = Enum.ScaleType.Crop
	view.Size = UDim2.new(1, -20, 1, -66)
	view.Position = UDim2.fromOffset(10, 10)
	view.Parent = card
	S.style:Round(view)
	local acts = row(card, "Acts", UDim2.new(0.5, 0, 1, -8))
	-- Roblox asks the player itself before anything is kept or shared.
	button(acts, "Keep", S.cfg.keep, 1, true, function()
		pcall(function()
			game:GetService("CaptureService"):PromptSaveCapturesToGallery({ id }, function() end)
		end)
	end)
	button(acts, "Share", S.cfg.share, 2, false, function()
		pcall(function()
			game:GetService("CaptureService"):PromptShareCapture(Content.fromUri(id), "", function() end, function() end)
		end)
	end)
	button(acts, "Away", S.cfg.close, 3, false, function()
		card:Destroy()
	end)
end
--- Takes a picture of what the camera sees now.
function S:Snap()
	local m = mode
	if not m or m.busy then
		return
	end
	m.busy = true
	local c = camera()
	local pose, size = c.CFrame, c.ViewportSize
	local at, look = pose.Position, pose.LookVector
	S.net:Request("photo", { x = at.X, y = at.Y, z = at.Z, lx = math.clamp(look.X, -1, 1), ly = math.clamp(look.Y, -1, 1), lz = math.clamp(look.Z, -1, 1), fov = math.clamp(c.FieldOfView, 5, 120), wide = math.clamp(size.X / math.max(1, size.Y), 0.3, 4) })
	-- Without the buttons of the game on it.
	local hidden = {}
	for _, one in (player:FindFirstChild("PlayerGui") :: Instance):GetChildren() do
		if one:IsA("ScreenGui") and one.Enabled then
			one.Enabled = false
			table.insert(hidden, one)
		end
	end
	local back = false
	local function restore(id: string?)
		if back then
			return
		end
		back = true
		for _, one in hidden do
			one.Enabled = true
		end
		m.busy = false
		S.Taken += 1
		if S.feel then
			S.feel:Cue("tick")
		end
		if id and mode == m then
			picture = id
			preview()
		end
	end
	task.spawn(function()
		task.wait()
		task.wait()
		local ok = pcall(function()
			game:GetService("CaptureService"):CaptureScreenshot(function(id: any)
				restore(tostring(id))
			end)
		end)
		if not ok then
			restore(nil)
		end
		-- Whatever happens, the buttons come back.
		task.wait(2)
		restore(nil)
	end)
end
local function free(on: boolean)
	local m = mode
	local root = S.kit:Body()
	if not m or not root then
		return
	end
	m.free = on
	root.Anchored = on
	local c = camera()
	if on then
		local x, y = c.CFrame:ToOrientation()
		m.at, m.pitch, m.yaw = c.CFrame.Position, x, y
		c.CameraType = Enum.CameraType.Scriptable
	else
		c.CameraType = Enum.CameraType.Custom
	end
end
--- Puts the camera away.
function S:Close()
	local m = mode
	if not m then
		return
	end
	free(false)
	mode = nil
	camera().FieldOfView = m.fov
	if m.tint then
		m.tint:Destroy()
	end
	player.CameraMode = m.was
	if gui then
		gui:Destroy()
		gui = nil
	end
	if S.slot then
		S.slot:Light(false)
	end
end
local function zoom(by: number)
	local m = mode
	m.zoom = math.clamp(m.zoom * by, 1, S.cfg.zoom)
	camera().FieldOfView = m.fov / m.zoom
end
--- Holds the camera up.
function S:Open()
	if mode or replay or not S.kit:Body() then
		return
	end
	local c = camera()
	mode = { zoom = 1, fov = c.FieldOfView, was = player.CameraMode, look = 1, free = false, busy = false, tint = nil }
	player.CameraMode = Enum.CameraMode.LockFirstPerson
	local g = Instance.new("ScreenGui")
	g.Name = "PhotoView"
	g.ResetOnSpawn = false
	g.DisplayOrder = 20
	g.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	g.Parent = player:WaitForChild("PlayerGui")
	gui = g
	for _, x in { 0, 1 } do
		for _, y in { 0, 1 } do
			for _, flat in { true, false } do
				-- Corners of a finder.
				local edge = Instance.new("Frame")
				edge.Name = "Edge"
				edge.BorderSizePixel = 0
				edge.BackgroundColor3 = Color3.new(1, 1, 1)
				edge.BackgroundTransparency = 0.25
				edge.AnchorPoint = Vector2.new(x, y)
				edge.Position = UDim2.fromScale(0.2 + x * 0.6, 0.16 + y * 0.56)
				edge.Size = if flat then UDim2.fromOffset(34, 3) else UDim2.fromOffset(3, 34)
				edge.Parent = g
			end
		end
	end
	local line = row(g, "Buttons", UDim2.new(0.5, 0, 1, -84))
	button(line, "Snap", S.cfg.snap, 1, true, function()
		S:Snap()
	end)
	button(line, "Out", "-", 2, false, function()
		zoom(1 / 1.35)
	end)
	button(line, "In", "+", 3, false, function()
		zoom(1.35)
	end)
	if S.cfg.looks then
		button(line, "Looks", S.cfg.look, 4, false, function()
			local m = mode
			m.look = m.look % #looks + 1
			local one = looks[m.look]
			local tint = m.tint or Instance.new("ColorCorrectionEffect")
			tint.Name = "PhotoTint"
			tint.TintColor, tint.Saturation, tint.Contrast, tint.Brightness = one.tint, one.saturation, one.contrast, one.brightness
			tint.Parent = camera()
			m.tint = tint
		end)
	end
	if S.cfg.free > 0 then
		button(line, "Free", S.cfg.fly, 5, false, function()
			free(not mode.free)
		end)
	end
	button(line, "Done", S.cfg.close, 6, false, function()
		S:Close()
	end)
	if S.slot then
		S.slot:Light(true)
	end
end
function S:Active(): boolean
	return mode ~= nil
end
local function fly(dt: number)
	local m = mode
	local root = S.kit:Body()
	if not root then
		S:Close()
		return
	end
	if not m.free then
		return
	end
	local move = if S.controls then S.controls:GetMoveVector() else Vector3.zero
	local pose = CFrame.Angles(0, m.yaw, 0) * CFrame.Angles(m.pitch, 0, 0)
	local lift = (if UserInputService:IsKeyDown(Enum.KeyCode.E) then 1 else 0) - (if UserInputService:IsKeyDown(Enum.KeyCode.Q) then 1 else 0)
	local at = m.at + (pose:VectorToWorldSpace(move) + Vector3.new(0, lift, 0)) * 14 * dt
	local off = at - root.Position
	-- It stays near its owner, so nobody looks into places they should not know.
	m.at = if off.Magnitude > S.cfg.free then root.Position + off.Unit * S.cfg.free else at
	camera().CFrame = CFrame.new(m.at) * pose
end
local function remember()
	local now = os.clock()
	local poses: { [BasePart]: CFrame } = {}
	local function add(model: Instance)
		for _, part in model:GetDescendants() do
			if part:IsA("BasePart") and part.Transparency < 1 then
				poses[part] = part.CFrame
			end
		end
		if model:IsA("BasePart") then
			poses[model] = model.CFrame
		end
	end
	for _, p in Players:GetPlayers() do
		if p.Character then
			add(p.Character)
		end
	end
	for _, model in CollectionService:GetTagged("Replay") do
		add(model)
	end
	table.insert(frames, { at = now, poses = poses })
	while frames[1] and now - frames[1].at > S.cfg.remember do
		table.remove(frames, 1)
	end
end
local function finish()
	local r = replay
	replay = nil
	for part in r.puppets do
		if part.Parent then
			part.LocalTransparencyModifier = 0
		end
	end
	r.folder:Destroy()
	r.gui:Destroy()
	camera().CameraType = Enum.CameraType.Custom
	S.Replays += 1
end
local function start(d: any)
	if replay or #frames < 3 then
		return
	end
	S:Close()
	local own = table.clone(frames)
	local till = own[#own].at
	local from = math.max(own[1].at, till - d.seconds)
	local folder = Instance.new("Folder")
	folder.Name = "Replay"
	folder.Parent = workspace
	local puppets: { [BasePart]: BasePart } = {}
	for _, frame in own do
		if frame.at < from - 0.1 then
			continue
		end
		for part in frame.poses do
			if puppets[part] or not part.Parent then
				continue
			end
			local puppet = part:Clone()
			for _, child in puppet:GetDescendants() do
				if not (child:IsA("DataModelMesh") or child:IsA("Decal") or child:IsA("SurfaceAppearance")) then
					child:Destroy()
				end
			end
			puppet.Anchored, puppet.CanCollide, puppet.CanQuery, puppet.CanTouch = true, false, false, false
			puppet.Parent = folder
			puppets[part] = puppet
		end
	end
	local g = Instance.new("ScreenGui")
	g.Name = "ReplayView"
	g.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	g.DisplayOrder = 20
	g.Parent = player:WaitForChild("PlayerGui")
	local label = Instance.new("TextLabel")
	label.Name = "ReplayWord"
	label.BackgroundTransparency = 1
	label.AnchorPoint = Vector2.new(0.5, 0)
	label.Position = UDim2.new(0.5, 0, 0, 12)
	label.Size = UDim2.fromOffset(240, 34)
	label.Text = S.style:Words(S.cfg.again)
	label.TextSize = 24
	label.Parent = g
	S.style:Loose(label, "title")
	replay = { frames = own, from = from, till = till, at = from, speed = d.speed, side = d.side, focus = d.focus, puppets = puppets, folder = folder, gui = g }
end
local function play(dt: number)
	local r = replay
	r.at += dt * r.speed
	local a: number, b: number, share: number = S.rules.between(r.frames, math.min(r.at, r.till))
	local first: { [BasePart]: CFrame }, second: { [BasePart]: CFrame } = r.frames[a].poses, r.frames[b].poses
	local focus: any = nil
	local body: any = r.focus or player.Character
	local heart = if body and body:IsA("Model") then body.PrimaryPart or body:FindFirstChild("HumanoidRootPart") else body
	for part: BasePart, puppet: BasePart in r.puppets do
		local one, two = first[part], second[part]
		local pose = if one and two then one:Lerp(two, share) else one or two
		puppet.Transparency = if pose then part.Transparency else 1
		part.LocalTransparencyModifier = 1
		if pose then
			puppet.CFrame = pose
			if part == heart or (not focus and body and part:IsDescendantOf(body)) then
				focus = pose
			end
		end
	end
	if focus and not (S.scenes and S.scenes:IsPlaying()) then
		r.seen = focus
		local c = camera()
		c.CameraType = Enum.CameraType.Scriptable
		local eye = S.rules.eye(r.side, focus.Position, r.look or focus.LookVector, (r.at - r.from) / math.max(0.1, r.till - r.from))
		r.look = r.look or focus.LookVector
		c.CFrame = CFrame.lookAt(eye, focus.Position)
	end
	S.Puppets = #r.folder:GetChildren()
	if r.at > r.till + 0.4 * r.speed then
		finish()
	end
end
--- Whether a replay runs.
function S:Replaying(): boolean
	return replay ~= nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["camera/photos"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.bar = ctx.systems["ui/toolbar"]
	S.feel = ctx.systems["fx/feel"]
	S.scenes = ctx.systems["camera/sequence"]
	S.Taken, S.Replays, S.Puppets = 0, 0, 0
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "replay" then
			start(d)
		end
	end)
end
function S:Start()
	if S.cfg.camera then
		S.slot = S.bar:Slot({ id = "Photos", name = S.cfg.word, icon = "photo", order = 10, use = function(down: boolean)
			if down then
				if mode then
					S:Close()
				else
					S:Open()
				end
			end
		end })
		task.spawn(function()
			local module = player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 10)
			if module then
				S.controls = (require(module) :: any):GetControls()
			end
		end)
		UserInputService.InputChanged:Connect(function(input: InputObject, taken: boolean)
			local m = mode
			local drag = input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseMovement
			if m and m.free and drag and not taken then
				m.yaw -= input.Delta.X * 0.005
				m.pitch = math.clamp(m.pitch - input.Delta.Y * 0.005, -1.4, 1.4)
			end
		end)
	end
	local beat = 0
	RunService.Heartbeat:Connect(function(dt)
		beat += dt
		if S.cfg.remember > 0 and beat >= 0.05 and not replay then
			beat = 0
			remember()
		end
	end)
	RunService.RenderStepped:Connect(function(dt)
		if replay then
			play(dt)
		elseif mode then
			fly(dt)
		end
	end)
end
return S
