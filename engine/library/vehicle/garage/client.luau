--!strict
-- What somebody sees who sits in a small vehicle: over the wheel or the stick
-- through the windscreen, or from behind. Needles, wheel and propeller follow at once.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local actions = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
type Row = { part: BasePart, at: CFrame }
type Group = { row: any, parts: { Row }, turn: number }
local seat: BasePart? = nil
local kind = ""
local view = "seat"
local groups: { Group } = {}
local needles: { { row: any, part: BasePart, now: number } } = {}
local folder: Folder
local hands: Folder? = nil
local head = { yaw = 0, up = 0, lean = 0, nod = 0, since = 0, speed = 0, power = 0, wheel = 0, stick = 0, back = CFrame.identity }
local ui: any = {}

local function ghost(part: BasePart)
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch, part.CastShadow = true, false, false, false, false
	part.LocalTransparencyModifier = 0
end
-- The own copy of what hands move, the one all others see is hidden meanwhile.
local function take(at: BasePart)
	local model = at.Parent
	local real = model and model:FindFirstChild("Hands") :: Folder?
	hands = real
	local n = 0
	for _, row in S.rules.moving[kind] do
		local group = { row = row, parts = {} :: { Row }, turn = 0 }
		local on = at.CFrame * CFrame.new(row.at[1], row.at[2], row.at[3]) * CFrame.Angles(math.rad(row.tilt), 0, 0)
		for _ in row.pieces do
			n += 1
			-- Children arrive in any order, so every piece carries its number.
			local from = real and real:FindFirstChild(tostring(n)) :: BasePart?
			if from then
				local part = from:Clone() :: BasePart
				for _, node in part:GetChildren() do
					node:Destroy()
				end
				ghost(part)
				part.Parent = folder
				table.insert(group.parts, { part = part, at = on:ToObjectSpace(from.CFrame) })
				from.LocalTransparencyModifier = 1
			end
		end
		table.insert(groups, group)
	end
	for _, row in S.rules.needles[kind] do
		local part = Instance.new("Part")
		part.Name = "Needle"
		ghost(part)
		part.Size = Vector3.new(0.045, row.long, 0.03)
		part.Color = S.style.colors.accent
		part.Material = Enum.Material.Neon
		part.Parent = folder
		table.insert(needles, { row = row, part = part, now = row.from })
	end
end
local function hide(on: boolean)
	local character = player.Character
	for _, part in if character then character:GetDescendants() else {} do
		if part:IsA("BasePart") or part:IsA("Decal") then
			part.LocalTransparencyModifier = if on or part:GetAttribute("Covered") then 1 else 0
		end
	end
end
local function free()
	local camera = workspace.CurrentCamera
	if camera and camera.CameraType == Enum.CameraType.Scriptable then
		camera.CameraType = Enum.CameraType.Custom
		camera.FieldOfView = 70
	end
end
local function leave()
	seat = nil
	folder:ClearAllChildren()
	local real = hands
	for _, from in if real then real:GetChildren() else {} do
		if from:IsA("BasePart") then
			from.LocalTransparencyModifier = 0
		end
	end
	hands = nil
	table.clear(groups)
	table.clear(needles)
	ui.gui.Enabled = false
	actions:UnbindAction("GarageView")
	hide(false)
	free()
end
function S:View(to: string)
	assert(to == "seat" or to == "behind", "a view is seat or behind")
	view = to
	if seat then
		hide(view == "seat")
		head.back = (seat :: BasePart).CFrame
		ui.view.Text = if view == "seat" then "From behind" else "From the seat"
	end
end
local function enter(at: BasePart)
	seat = at
	kind = at:GetAttribute("Garage") :: string
	head.yaw, head.up, head.power = 0, 0, 0
	take(at)
	ui.gui.Enabled = true
	S:View("seat")
	actions:BindAction("GarageView", function(_, state)
		if state == Enum.UserInputState.Begin then
			S:View(if view == "seat" then "behind" else "seat")
		end
		return Enum.ContextActionResult.Sink
	end, false, Enum.KeyCode.V, Enum.KeyCode.ButtonY)
	if S.notify then
		local touch = UserInputService.TouchEnabled
		S.notify:Show(
			if kind == "plane"
				then (if touch then "Go for power, Climb lifts the nose" else "W gives power, R lifts the nose, F lowers it")
				else (if touch then "Go drives, Left and Right steer" else "WASD drives, V changes the view"),
			"info"
		)
	end
end
-- What a dial shows, in the numbers written on it.
local function value(shows: string, at: BasePart, speed: number): number
	if shows == "speed" then
		return speed * 1.5
	elseif shows == "power" then
		return head.power
	elseif shows == "height" then
		return at.Position.Y - ((at:GetAttribute("Ground") or at.Position.Y) :: number)
	end
	local _, _, roll = at.CFrame:ToOrientation()
	return math.deg(roll)
end
local function step(dt: number)
	local h = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	local now = h and h.SeatPart
	local at = if now and now:GetAttribute("Garage") then now else nil
	if at ~= seat then
		if seat then
			leave()
		end
		if at then
			enter(at)
		end
	end
	if not at then
		return
	end
	local gas, turn, pitch = S.drive:Held()
	local velocity = at.AssemblyLinearVelocity
	local speed = velocity:Dot(at.CFrame.LookVector)
	local ease = 1 - math.exp(-dt * 6)
	local slow = 1 - math.exp(-dt * 1.6)
	head.power += (math.abs(gas) * 0.8 + math.min(0.2, math.abs(speed) / 200) - head.power) * slow
	head.wheel += (turn - head.wheel) * ease
	head.stick += (pitch - head.stick) * ease
	for _, g in groups do
		local on = at.CFrame * CFrame.new(g.row.at[1], g.row.at[2], g.row.at[3]) * CFrame.Angles(math.rad(g.row.tilt), 0, 0)
		if g.row.does == "wheel" then
			on *= CFrame.Angles(0, 0, -head.wheel * 1.9)
		elseif g.row.does == "stick" then
			on *= CFrame.Angles(head.stick * 0.28, 0, -head.wheel * 0.3)
		elseif g.row.does == "throttle" then
			on *= CFrame.Angles(0.5 - head.power, 0, 0)
		else
			g.turn += dt * (4 + 38 * head.power)
			on *= CFrame.Angles(0, 0, g.turn)
		end
		for _, r in g.parts do
			r.part.CFrame = on * r.at
		end
	end
	for _, n in needles do
		n.now += (value(n.row.shows, at, speed) - n.now) * ease
		local r = n.row
		-- A needle turns around the middle of its dial, the level bar around its own.
		n.part.CFrame = at.CFrame
			* CFrame.new(r.x, r.y, r.z)
			* CFrame.Angles(0, 0, -math.rad(S.rules.turn(r, n.now)))
			* CFrame.new(0, if r.shows == "roll" then 0 else r.long * 0.42, 0)
	end
	local camera = workspace.CurrentCamera
	if not camera or player:GetAttribute("Watching") then
		return
	end
	-- The body goes on straight ahead while the vehicle turns, brakes or lands.
	local jerk = math.clamp((speed - head.speed) / math.max(dt, 1e-3), -50, 50)
	head.speed = speed
	head.lean += (math.clamp(head.wheel * speed * 0.07, -5, 5) - head.lean) * ease
	head.nod += (math.clamp(jerk * 0.06, -3, 1.6) - head.nod) * ease
	if os.clock() - head.since > 1.2 then
		head.yaw -= head.yaw * ease * 0.5
		head.up -= head.up * ease * 0.5
	end
	camera.CameraType = Enum.CameraType.Scriptable
	local way = CFrame.Angles(0, -math.rad(head.yaw), 0) * CFrame.Angles(math.rad(head.up), 0, 0)
	if view == "seat" then
		local eye = S.rules.eyes[kind]
		local shiver = math.sin(os.clock() * 31) * 0.008 * math.min(1, math.abs(speed) / 60)
		camera.CFrame = at.CFrame
			* CFrame.new(eye[1] + head.lean * 0.03, eye[2] + shiver, eye[3])
			* CFrame.Angles(0, -head.wheel * 0.12, 0)
			* way
			* CFrame.Angles(math.rad(head.nod - 7), 0, -math.rad(head.lean))
		camera.FieldOfView = 74 + 8 * math.min(1, math.abs(speed) / 120)
	else
		-- The camera behind swings after, so one sees which way it turns.
		head.back = head.back:Lerp(at.CFrame, 1 - math.exp(-dt * 4))
		local far = S.rules.behind[kind]
		local goal = at.Position + Vector3.new(0, 2, 0)
		local from = CFrame.new(goal) * head.back.Rotation * way * CFrame.new(0, far[1] - 2, far[2])
		camera.CFrame = CFrame.lookAt(from.Position, goal)
		camera.FieldOfView = 70 + 8 * math.min(1, math.abs(speed) / 120)
	end
end
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["vehicle/garage"]
	S.drive = ctx.systems["vehicle/car"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.notify = ctx.systems["ui/notify"]
	folder = Instance.new("Folder")
	folder.Name = "GarageView"
	folder.Parent = workspace
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Garage"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	gui.Parent = player:WaitForChild("PlayerGui")
	-- At the left edge, above the thumb of a phone and clear of the dials.
	local function button(name: string, text: string, y: number, wide: number): TextButton
		local b = Instance.new("TextButton")
		b.Name = name
		b.Text = text
		b.TextSize = 16
		b.Modal = true
		b.Size = UDim2.fromOffset(wide, 44)
		b.AnchorPoint = Vector2.new(0, 0.5)
		b.Position = UDim2.new(0, 14, 0.42, y)
		b.Parent = gui
		S.style:Button(b, false)
		return b
	end
	ui.gui = gui
	ui.view = button("View", "From behind", -26, 128)
	ui.view.Activated:Connect(function()
		S:View(if view == "seat" then "behind" else "seat")
	end)
	button("GetOut", "Get out", 26, 128).Activated:Connect(function()
		S.net:Request("garage-out", {})
	end)
	UserInputService.InputChanged:Connect(function(input: InputObject, taken: boolean)
		local drag = input.UserInputType == Enum.UserInputType.Touch and not taken
			or input.UserInputType == Enum.UserInputType.MouseMovement and UserInputService:IsMouseButtonPressed(Enum.UserInputType.MouseButton2)
		if seat and drag then
			head.yaw = math.clamp(head.yaw + input.Delta.X * 0.28, -140, 140)
			head.up = math.clamp(head.up - input.Delta.Y * 0.2, -40, 40)
			head.since = os.clock()
		end
	end)
	RunService:BindToRenderStep("RisebrickGarage", Enum.RenderPriority.Camera.Value + 2, step)
end
return S
