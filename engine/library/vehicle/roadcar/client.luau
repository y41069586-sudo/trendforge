--!strict
-- What somebody in a car sees: through the windscreen, over the steering wheel,
-- with the head leaning into the curve. The driver's own car answers at once.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local SoundService = game:GetService("SoundService")
local player = Players.LocalPlayer
local S = {} :: any
local heard: { [number]: any } = {}
local shown: { [number]: any } = {}
local mine: { index: number, seat: number }? = nil
local head = { yaw = 0, up = 0, lean = 0, nod = 0, jolt = 0, since = 0 }
local ui: any = {}
local arrows: { { Part } } = {}
local folder: Folder
local steering: Model? = nil
local needles: { Model } = {}
local glow: Part? = nil
local sentAt, sentKey = 0, ""

local function pose(s: any): CFrame
	return CFrame.new(s.x, s.y, s.z) * CFrame.Angles(0, -s.yaw, 0)
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "RoadCar"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	gui.Parent = player:WaitForChild("PlayerGui")
	local board = S.gauges:Board(gui, "Speedo", 150, 166, "main")
	board.frame.AnchorPoint = Vector2.new(0, 1)
	board.frame.Position = UDim2.new(0, 14, 1, -14)
	local top = math.ceil(S.cfg.top * 1.5 / 30) * 30
	ui.speed = S.gauges:Dial(board, "Speed", 14, 14, 122, { to = top, big = 6, small = 5, title = "km/h", zones = {} })
	local get = Instance.new("TextButton")
	get.Name = "GetOut"
	get.Text = "Get out"
	get.TextSize = 17
	get.Modal = true
	get.Size = UDim2.fromOffset(112, 44)
	get.AnchorPoint = Vector2.new(0, 1)
	get.Position = UDim2.new(0, 176, 1, -20)
	get.Parent = gui
	S.style:Button(get, false)
	get.Activated:Connect(function()
		S.net:Request("car-out", {})
	end)
	local function fit()
		local tall = workspace.CurrentCamera.ViewportSize.Y
		-- The thumbs of a phone lie in both lower corners.
		local low = tall < 500
		board.Scale(if low then 0.62 else math.clamp(tall / 860, 0.8, 1.15))
		board.frame.AnchorPoint = if low then Vector2.new(0.5, 1) else Vector2.new(0, 1)
		board.frame.Position = if low then UDim2.new(0.5, -60, 1, -8) else UDim2.new(0, 14, 1, -14)
		get.Position = if low then UDim2.new(0.5, 4, 1, -14) else UDim2.new(0, 176, 1, -20)
	end
	fit()
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fit)
	ui.gui, ui.out = gui, get
end
-- Arrows on the road that show the way.
local function guide(s: any)
	local path = S.path
	local on = path ~= nil and s ~= nil
	local from = 0
	if path and s then
		from = S.rules.along(path, s.x, s.z)
	end
	for i = 1, 7 do
		local pair = arrows[i]
		if not pair then
			pair = {}
			for k = 1, 2 do
				local part = Instance.new("Part")
				part.Name = "Arrow"
				part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch, part.CastShadow = true, false, false, false, false
				part.Size = Vector3.new(0.7, 0.05, 3)
				part.Material = Enum.Material.Neon
				part.Color = S.style.colors.accent
				part.Parent = folder
				pair[k] = part
			end
			arrows[i] = pair
		end
		-- They stay on their places while the car drives over them.
		local far = (math.floor(from / 15) + i) * 15 + 6
		local there = on and far < path.all
		for k, part in pair do
			if there and s then
				local x, z, yaw = S.rules.on(path, far)
				local side = if k == 1 then 1 else -1
				part.CFrame = CFrame.new(x, s.y + 0.16, z) * CFrame.Angles(0, -yaw, 0) * CFrame.Angles(0, math.rad(42) * side, 0) * CFrame.new(0, 0, 1.4)
				part.Transparency = 0.15 + i * 0.09
			else
				part.Transparency = 1
			end
		end
	end
end
local function hide(on: boolean)
	local character = player.Character
	for _, part in if character then character:GetDescendants() else {} do
		if part:IsA("BasePart") or part:IsA("Decal") then
			-- What lies under a mesh in the hand stays hidden.
			part.LocalTransparencyModifier = if on or part:GetAttribute("Covered") then 1 else 0
		end
	end
end
local function leave()
	mine = nil
	ui.gui.Enabled = false
	guide(nil)
	hide(false)
	S.hum:Stop()
	if steering then
		steering:Destroy()
		steering = nil
	end
	for _, needle in needles do
		needle:Destroy()
	end
	table.clear(needles)
	if glow then
		glow:Destroy()
		glow = nil
	end
	local camera = workspace.CurrentCamera
	if camera and camera.CameraType == Enum.CameraType.Scriptable then
		camera.CameraType = Enum.CameraType.Custom
		camera.FieldOfView = 70
	end
end
local function step(dt: number)
	for i, h in heard do
		local model = folder.Parent and workspace:FindFirstChild("Cars") and (workspace :: any).Cars:FindFirstChild("Car" .. i)
		if not model then
			continue
		end
		local s = shown[i]
		if not s then
			s = table.clone(h)
			shown[i] = s
		end
		local me = mine
		local own = me ~= nil and me.index == i and me.seat == 1
		local late = math.min(0.3, os.clock() - h.at)
		local dx, dz = S.rules.way(h.yaw)
		local x, z = h.x + dx * h.v * late, h.z + dz * h.v * late
		if own then
			local move = if S.controls then S.controls:GetMoveVector() else Vector3.zero
			local ix, iy = math.clamp(move.X, -1, 1), math.clamp(-move.Z, -1, 1)
			-- Walls are the business of the server, its answer pulls the car back.
			S.rules.step(s, dt, ix, iy, S.rules.tuned(S.cfg, player:GetAttribute("TuneSpeed"), player:GetAttribute("TunePull")), function()
				return nil
			end)
			local key = string.format("%.1f %.1f", ix, iy)
			local now = os.clock()
			if key ~= sentKey and now - sentAt > 0.06 or now - sentAt > 0.35 then
				sentKey, sentAt = key, now
				S.net:Request("car", { x = ix, y = iy })
			end
		end
		local k = 1 - math.exp(-dt * (if own then 3 else 11))
		if math.abs(x - s.x) + math.abs(z - s.z) > 30 then
			s.x, s.z, s.yaw, k = x, z, h.yaw, 1
		end
		s.x += (x - s.x) * k
		s.z += (z - s.z) * k
		s.y += (h.y - s.y) * (1 - math.exp(-dt * 9))
		s.yaw += ((h.yaw - s.yaw + math.pi) % (2 * math.pi) - math.pi) * k
		s.v += (h.v - s.v) * k
		if not own then
			s.steer = h.steer
		end
		model:PivotTo(pose(s))
	end
end
-- What moves before the eyes is as finely made as the rest of the car.
local function own(name: string): Model
	local made: Model = S.models:Make(name, { plain = true })
	made.Parent = folder
	S.models:Pose(made, name)
	return made
end
-- Wheel, needles and a soft light under the roof belong to whoever sits inside.
local function cabin(s: any, seat: any, speed: number)
	local at = pose(s)
	if S.cfg.steering ~= "" and not steering then
		steering = own(S.cfg.steering)
	end
	if steering then
		local to = S.cfg.steeringAt
		steering:PivotTo(at * CFrame.new(to[1], to[2], to[3]) * CFrame.Angles(math.rad(S.cfg.steeringTilt), 0, 0) * CFrame.Angles(0, 0, -s.steer * 4.2))
	end
	for i, row in S.cfg.needles do
		if not needles[i] then
			needles[i] = own(row.model)
		end
		local share = S.rules.shown(row.shows, speed, S.cfg.top, os.clock())
		local turn = row.from + (row.to - row.from) * share
		needles[i]:PivotTo(at * CFrame.new(row.at[1], row.at[2], row.at[3]) * CFrame.Angles(math.rad(row.tilt), 0, 0) * CFrame.Angles(0, 0, -math.rad(turn)))
	end
	if S.cfg.light > 0 then
		local lamp: Part = glow or Instance.new("Part")
		if not glow then
			lamp.Name = "CabinLight"
			lamp.Anchored, lamp.CanCollide, lamp.CanQuery, lamp.CanTouch, lamp.CastShadow = true, false, false, false, false
			lamp.Transparency = 1
			lamp.Size = Vector3.new(0.2, 0.2, 0.2)
			local shine = Instance.new("PointLight")
			shine.Color = Color3.fromRGB(255, 236, 208)
			shine.Range = 9
			shine.Brightness = S.cfg.light
			shine.Shadows = false
			shine.Parent = lamp
			lamp.Parent = folder
			glow = lamp
		end
		lamp.CFrame = at * CFrame.new(0, seat[2] + S.cfg.eyes + 0.3, seat[3] - 0.6)
	end
end
local function look(dt: number)
	local me = mine
	local s = me and shown[me.index]
	if not me or not s or player:GetAttribute("Watching") then
		return
	end
	local camera = workspace.CurrentCamera
	camera.CameraType = Enum.CameraType.Scriptable
	local seat: any = S.cfg.seats[me.seat] or S.cfg.seats[1]
	local speed = math.abs(s.v)
	-- The body goes on straight ahead while the car turns or brakes.
	local ease = 1 - math.exp(-dt * 5)
	local before = S.speed or s.v
	S.speed = s.v
	local jerk = math.clamp((s.v - before) / math.max(dt, 1e-3), -50, 50)
	head.lean += (math.clamp(s.steer * s.v * 0.16, -4, 4) - head.lean) * ease
	head.nod += (math.clamp(jerk * 0.05, -2.4, 1.4) - head.nod) * ease
	head.jolt = math.max(0, head.jolt - dt * 3)
	-- Free to look around, straight ahead again after a moment.
	if os.clock() - head.since > 1.2 and speed > 5 then
		head.yaw -= head.yaw * ease * 0.6
		head.up -= head.up * ease * 0.6
	end
	local shiver = math.sin(os.clock() * 31) * 0.006 * math.min(1, speed / 40) + math.sin(os.clock() * 47) * 0.05 * head.jolt
	local eye = pose(s)
		* CFrame.new(seat[1] + head.lean * 0.03, seat[2] + S.cfg.eyes + shiver, seat[3] - 0.3)
		* CFrame.Angles(0, -math.rad(head.yaw) - s.steer * 0.35, 0)
		* CFrame.Angles(math.rad(head.up + head.nod - 5), 0, 0)
		* CFrame.Angles(0, 0, -math.rad(head.lean))
	camera.CFrame = eye
	camera.FieldOfView = 72 + 8 * math.min(1, speed / S.cfg.top)
	cabin(s, seat, speed)
	ui.speed.Set(speed * 1.5, tostring(math.round(speed * 1.5)))
	S.hum.Volume = 0.05 + math.min(0.2, speed / 300)
	S.hum.PlaybackSpeed = 0.5 + speed / S.cfg.top * 0.7
	guide(if me.seat == 1 then s else nil)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/roadcar"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.gauges = ctx.systems["ui/gauges"]
	S.models = ctx.systems["world/models"]
	S.feel = ctx.systems["fx/feel"]
	S.notify = ctx.systems["ui/notify"]
	S.path = if #cfg.route > 1 then S.rules.path(cfg.route) else nil
	folder = Instance.new("Folder")
	folder.Name = "RoadCarView"
	folder.Parent = workspace
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "car-state" then
			d.at = os.clock()
			heard[d.i] = d
		elseif topic == "car-in" then
			for i, row in cfg.cars do
				if row.name == d.name then
					mine = { index = i, seat = d.seat }
				end
			end
			head.yaw, head.up = 0, 0
			ui.gui.Enabled = true
			hide(true)
			S.hum:Play()
			if S.feel then
				S.feel:Cue("gate")
			end
			if S.notify and d.seat == 1 then
				S.notify:Show(if UserInputService.TouchEnabled then "The stick drives, follow the arrows" else "WASD drives, follow the arrows", "info")
			end
		elseif topic == "car-out" then
			leave()
		elseif topic == "car-bump" then
			head.jolt = math.clamp(d.v / 14, 0.5, 2.4)
			if S.feel then
				S.feel:Cue(if d.v > 25 then "hurt" else "step")
			end
		end
	end)
end
function S:Start()
	if #S.cfg.cars == 0 then
		return
	end
	-- One endless sound of Roblox as engine. Unproven: nobody heard it in Studio yet.
	local hum = Instance.new("Sound")
	hum.Name = "Engine"
	hum.SoundId = "rbxasset://sounds/action_falling.mp3"
	hum.Looped = true
	hum.Volume = 0
	hum.Parent = SoundService
	S.hum = hum
	build()
	task.spawn(function()
		local module = player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 10)
		if module then
			S.controls = (require(module) :: any):GetControls()
		end
	end)
	UserInputService.InputChanged:Connect(function(input: InputObject, taken: boolean)
		local drag = input.UserInputType == Enum.UserInputType.Touch and not taken
			or input.UserInputType == Enum.UserInputType.MouseMovement and UserInputService:IsMouseButtonPressed(Enum.UserInputType.MouseButton2)
		if mine and drag then
			head.yaw = math.clamp(head.yaw + input.Delta.X * 0.28, -140, 140)
			head.up = math.clamp(head.up - input.Delta.Y * 0.2, -40, 40)
			head.since = os.clock()
		end
	end)
	RunService:BindToRenderStep("RisebrickRoadCar", Enum.RenderPriority.Camera.Value + 2, function(dt: number)
		step(dt)
		look(dt)
	end)
end
return S
