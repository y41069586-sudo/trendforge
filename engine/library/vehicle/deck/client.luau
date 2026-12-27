--!strict
-- What the crew sees and does: the land outside, the plane that tilts, levers for
-- whoever flies, the way ahead for everybody, and the picture after landing.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local actions = game:GetService("ContextActionService")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local ui: any = {}
local plan: any = nil
local state: any = nil
-- Where the plane is drawn, always a little behind the numbers of the server.
local at = { x = 0, y = 0, side = 0, heading = 0, pitch = 0, roll = 0, speed = 0, climb = 0 }
local seen = 0
local report: any = nil
local spins: { { parts: { any }, at: CFrame, turn: number, index: number } } = {}
local wheels: { any } = {}
local keys = { up = 0, down = 0 }
local view = "outside"
-- Where the pilot looks when they turn their head.
local head = { yaw = 0, up = 0, since = 0, lean = 0, nod = 0 }
local moves: { any } = {}
local marks: { [any]: boolean } = {}
local falling = 0
local shake = 0

-- Building blocks of the panel ---------------------------------------------------
local function frame(parent: Instance, name: string, size: UDim2, position: UDim2, anchor: Vector2?): Frame
	local f = Instance.new("Frame")
	f.Name = name
	f.Size, f.Position, f.AnchorPoint = size, position, anchor or Vector2.zero
	f.BorderSizePixel = 0
	f.Parent = parent
	return f
end
local function words(parent: Instance, name: string, size: UDim2, position: UDim2, big: number, role: string?): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.Size, l.Position = size, position
	l.BackgroundTransparency = 1
	l.TextSize = big
	l.TextWrapped = big > 15
	l.Text = ""
	S.style:Text(l, role or "body")
	l.Parent = parent
	return l
end
local green, red, amber = Color3.fromRGB(96, 214, 118), Color3.fromRGB(232, 74, 58), Color3.fromRGB(240, 176, 66)
local chalk = Color3.fromRGB(244, 241, 226)

local function ask(what: string, value: number)
	S.net:Ask("deck", { what = what, value = value }, function(ok)
		if ok then
			S.style:Act("press")
			return
		end
		S.style:Act("deny")
		local lever = if what == "brake" then ui.brake elseif ui.levers[what] then ui.levers[what].frame else nil
		if lever then
			S.style:Shake(lever)
		end
	end)
end
local function check()
	local row = state and S.cfg.checks[state.checked + 1]
	if row and row.spot == "" and state.phase == "parked" and not state.halt then
		ask("check", state.checked + 1)
	end
end
function S:Pull(what: string)
	if not state then
		return
	end
	if what == "gear" then
		ask("gear", if state.wheels > 0.5 then 0 else 1)
	elseif what == "flaps" then
		ask("flaps", if state.flaps >= 1 then 0 else state.flaps + 0.5)
	elseif what == "brake" then
		ask("brake", if state.brake then 0 else 1)
	end
end
local hand: number? = nil
local lastHand, lastStick = 0, 0
local sentStick = { x = 0, y = 0 }
local function push(value: number)
	hand = math.clamp(value, 0, 1)
end

-- The strip with the way ahead: where from, where to, and what lies between.
local function route(gui: Instance)
	local style, gauges = S.style, S.gauges
	local way = gauges:Board(gui, "Way", 420, 36)
	way.frame.AnchorPoint = Vector2.new(0.5, 1)
	way.frame.Position = UDim2.new(0.5, 0, 1, -6)
	local line = frame(way.frame, "Line", UDim2.new(1, -104, 0, 4), UDim2.new(0, 22, 0.5, 0), Vector2.new(0, 0.5))
	line.BackgroundColor3 = style.colors.ink:Lerp(style.colors.panel, 0.6)
	local done = frame(line, "Done", UDim2.fromScale(0, 1), UDim2.new())
	done.BackgroundColor3 = style.colors.accent
	local mark = frame(line, "Mark", UDim2.fromOffset(26, 26), UDim2.fromScale(0, 0.5), Vector2.new(0.5, 0.5))
	mark.BackgroundColor3 = style.colors.ink
	mark.ZIndex = 3
	local ink: Color3 = style.colors.ink
	S.paint:Fill(S.paint:Label(mark, "Plane"), `mark plane {ink:ToHex()}`, function()
		return S.paint.rules.mark(64, "plane", { ink.R, ink.G, ink.B }, S.paint.rest)
	end, function(ok)
		mark.BackgroundTransparency = if ok then 1 else 0
		if not ok then
			mark.Size = UDim2.fromOffset(12, 12)
		end
	end)
	ui.way, ui.line, ui.done, ui.mark, ui.stops = way, line, done, mark, {}
	ui.left = gauges:Words(way, "Left", 342, 4, 64, 28, 15, "value")
end
local function build()
	local style, gauges = S.style, S.gauges
	local gui = Instance.new("ScreenGui")
	gui.Name = "Deck"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	gui.Parent = player:WaitForChild("PlayerGui")
	ui.gui = gui
	route(gui)

	-- In front of the pilot: how fast, how high, and how it lies in the air.
	local stall: number, cruise: number = S.cfg.stall, S.cfg.cruise
	local fast = math.ceil(cruise * 1.5 / 50) * 50
	local high = math.ceil(S.cfg.ceiling * 1.05 / 100) * 100
	local n: number = S.cfg.engines
	-- A phone in the hand is low, there only the three that matter are left.
	local function dials(small: boolean)
		local low = small and not S.glass
		if ui.dash then
			ui.dash.frame:Destroy()
			ui.power = nil
		end
		local size, middle, left = 112, 140, if low then 12 else 104
		local real = S.glass
		local board = gauges:Board(real or gui, "Dash", if low then 388 else 572, if low then 156 else 172, "main")
		board.frame.AnchorPoint = if real then Vector2.zero else Vector2.new(0.5, 1)
		local y = if low then 72 else 79
		ui.speed = gauges:Dial(board, "Speed", left, y - size / 2, size, {
			to = fast, big = fast // 50, small = 5, title = "Speed",
			zones = { { from = 0, to = stall, color = red }, { from = stall, to = stall * 1.15, color = amber }, { from = stall * 1.15, to = cruise * 1.2, color = green }, { from = cruise * 1.2, to = fast, color = amber } },
		})
		ui.horizon = gauges:Horizon(board, "Horizon", left + size + 6, y - middle / 2, middle)
		ui.height = gauges:Dial(board, "Height", left + size + middle + 12, y - size / 2, size, {
			to = high, big = if high % 300 == 0 then 6 else 5, small = 5, title = "Height",
			zones = { { from = 0, to = 60, color = amber } },
		})
		if not low then
			ui.power = gauges:Dial(board, "Engines", 14, 56, 86, {
				to = 100, big = 4, small = 5, title = "Power", needle = chalk,
				zones = { { from = 30, to = 92, color = green }, { from = 92, to = 100, color = amber } },
			})
			ui.fuel = gauges:Dial(board, "Fuel", 472, 56, 86, {
				to = 100, big = 4, small = 2, title = "Fuel", needle = chalk,
				zones = { { from = 0, to = 20, color = red } },
			})
			-- Lamps over the small ones: every engine, too slow, wheels.
			ui.lamps = {}
			for i = 1, n do
				ui.lamps[i] = gauges:Lamp(board, "Engine" .. i, 57 - n * 13 + (i - 1) * 26, 22, 26, green)
			end
			ui.slow = gauges:Lamp(board, "Slow", 477, 13, 26, red)
			ui.down = gauges:Lamp(board, "Down", 527, 13, 26, green)
			gauges:Words(board, "SlowName", 466, 39, 48, 16, 12).Text = "Slow"
			gauges:Words(board, "DownName", 516, 39, 48, 16, 12).Text = "Gear"
		end
		ui.dash = board
	end

	-- Levers at the right edge, above the jump button of a phone.
	local side = gauges:Board(gui, "Levers", 232, 246, "main")
	side.frame.AnchorPoint = Vector2.new(1, 0.5)
	side.frame.Position = UDim2.new(1, -12, 0.42, 0)
	-- The next step of the checklist, one button in the middle.
	local step = Instance.new("TextButton")
	step.Name = "Check"
	step.Text, step.TextSize = "", 19
	step.Size = UDim2.fromOffset(250, 52)
	step.AnchorPoint = Vector2.new(0.5, 1)
	step.Position = UDim2.new(0.5, 0, 1, -64)
	step.Visible = false
	step.Parent = gui
	style:Button(step, true)
	step.Activated:Connect(check)
	ui.check = step
	-- The keys stand in the corner, never on top of an instrument or a voice.
	ui.keys = gauges:Board(gui, "Keys", 172, 138, "main")
	ui.keys.frame.AnchorPoint = Vector2.new(1, 0)
	ui.keys.frame.Position = UDim2.new(1, -12, 0, 12)
	for i, row in { { "WASD", "Steer" }, { "E  Q", "Throttle" }, { "G", "Wheels" }, { "F", "Flaps" }, { "B", "Brake" } } do
		local y = 9 + (i - 1) * 24
		local cap = gauges:Words(ui.keys, "Key" .. i, 12, y, 58, 24, 15, "title")
		local what = gauges:Words(ui.keys, "What" .. i, 74, y, 90, 24, 15)
		cap.Text, what.Text = row[1], row[2]
		cap.TextXAlignment, what.TextXAlignment = Enum.TextXAlignment.Left, Enum.TextXAlignment.Left
	end
	ui.side, ui.levers = side, {}
	local typed = not UserInputService.TouchEnabled
	for i, l in {
		{ id = "throttle", name = "Throttle", key = "E / Q", grip = "ball", notches = 5, color = Color3.fromRGB(208, 52, 40) },
		{ id = "gear", name = "Wheels", key = "G", grip = "wheel", notches = 2, color = Color3.fromRGB(206, 204, 196) },
		{ id = "flaps", name = "Flaps", key = "F", grip = "wing", notches = 3, color = Color3.fromRGB(222, 164, 58) },
	} do
		local x = 16 + (i - 1) * 68
		local tall = if typed then 118 else 134
		gauges:Words(side, l.name .. "Name", x - 5, 16, 74, 16, 13).Text = l.name
		ui.levers[l.id] = gauges:Lever(side, l.name, x, 36, 64, tall, { grip = l.grip, notches = l.notches, color = l.color, size = if l.id == "throttle" then 0.66 else 0.84 })
		if typed then
			gauges:Words(side, l.name .. "Key", x, 155, 64, 16, 13).Text = l.key
		end
		if l.id ~= "throttle" then
			ui.levers[l.id].frame.Activated:Connect(function()
				S:Pull(l.id)
			end)
		end
	end
	local slot = ui.levers.throttle.frame
	local holding = false
	local function follow(input: any)
		local down = (input.Position.Y - slot.AbsolutePosition.Y) / math.max(1, slot.AbsoluteSize.Y)
		push(1 - (down - 0.14) / 0.72)
	end
	slot.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			holding = true
			follow(input)
		end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if holding and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
			follow(input)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			holding = false
		end
	end)
	-- Keys below: the brake and one switch for every engine.
	local function key(name: string, x: number, wide: number, done: () -> ()): TextButton
		local b = Instance.new("TextButton")
		b.Name, b.Text = name, name
		b.TextSize = 15
		gauges:Put(b, side, x, 180, wide, 48)
		b.Parent = side.frame
		style:Button(b, false)
		b.Activated:Connect(function()
			done()
		end)
		return b
	end
	ui.brake = key("Brake", 16, 92, function()
		S:Pull("brake")
	end)
	ui.engines = {}
	local each = (108 - (n - 1) * 4) / n
	for i = 1, n do
		ui.engines[i] = key(tostring(i), 112 + (i - 1) * (each + 4), each, function()
			ask("engine", i)
		end)
	end

	-- The whole thing from above, with a sign wherever something is wrong.
	local parts = {}
	for name, list in S.parts do
		for _, piece in list do
			table.insert(parts, { part = piece.part, home = piece.home, clear = piece.clear, model = name })
		end
	end
	ui.all = parts
	local chart = gauges:Board(gui, "Chart", 168, 168)
	ui.chart = chart
	ui.plan = gauges:Plan(chart.frame, "Plan", parts, S.base, 288, 288, "plan")
	gauges:Put(ui.plan.frame, chart, 12, 12, 144, 144)

	local was: boolean? = nil
	local function fit()
		local tall = workspace.CurrentCamera.ViewportSize.Y
		local k = math.clamp(tall / 860, 0.72, 1.15)
		local low = tall < 500
		if low ~= was then
			was = low
			dials(low)
		end
		local board = ui.dash
		board.Scale(if S.glass then 1 elseif low then 0.62 else k)
		side.Scale(if low then 0.84 else k)
		ui.keys.Scale(if low then 0.8 else k)
		ui.way.Scale(if low then 0.72 else math.max(0.85, k))
		chart.Scale(if low then 0.62 else k)
		board.frame.Position = if S.glass then UDim2.new() else UDim2.new(0.5, 0, 1, -10 - ui.way.frame.Size.Y.Offset)
		chart.frame.Position = UDim2.fromOffset(12, if low then 60 else 76)
	end
	fit()
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fit)

	-- After the flight: what is still attached.
	local card = frame(gui, "Report", UDim2.fromOffset(400, 330), UDim2.new(1, -28, 0.5, 0), Vector2.new(1, 0.5))
	style:Panel(card, "main")
	card.Visible = false
	ui.card = card
	ui.title = words(card, "Title", UDim2.new(1, -32, 0, 40), UDim2.fromOffset(16, 14), 30, "title")
	ui.title.TextXAlignment = Enum.TextXAlignment.Left
	ui.line2 = words(card, "Line", UDim2.new(0.46, -16, 0, 44), UDim2.fromOffset(16, 112), 16, "body")
	ui.line2.TextXAlignment = Enum.TextXAlignment.Left
	ui.line2.TextYAlignment = Enum.TextYAlignment.Top
	ui.stars = {}
	for i = 1, 3 do
		ui.stars[i] = frame(card, "Star" .. i, UDim2.fromOffset(46, 46), UDim2.fromOffset(16 + (i - 1) * 52, 58))
		ui.stars[i].BackgroundTransparency = 1
	end
	ui.lost = words(card, "Lost", UDim2.new(0.42, -8, 0, 150), UDim2.fromOffset(16, 158), 15, "soft")
	ui.lost.TextXAlignment, ui.lost.TextYAlignment = Enum.TextXAlignment.Left, Enum.TextYAlignment.Top
	-- What came home, seen from above.
	ui.home = S.gauges:Plan(card, "Home", ui.all, S.base, 400, 400, "large")
	ui.home.frame.Size, ui.home.frame.Position = UDim2.fromOffset(200, 200), UDim2.new(1, -216, 0, 112)
end
local grades = { soft = "Soft as butter", firm = "A firm landing", hard = "That was hard", crash = "Nothing held" }
local function show(r: any)
	report = r
	ui.title.Text = if r.crashed then "Down the hard way" elseif r.reached then "You made it" else "Down in one piece"
	ui.line2.Text = `{r.place}. {grades[r.grade] or ""}.`
	local gold = Color3.fromRGB(255, 196, 64)
	for i, star in ui.stars do
		star:ClearAllChildren()
		local won = i <= r.stars
		S.paint:Fill(S.paint:Label(star, "Tin"), `star {won}`, function()
			return S.paint.rules.star(96, { gold.R, gold.G, gold.B }, won, S.paint.rest)
		end, function(ok)
			if not ok then
				star.BackgroundTransparency = 0
				star.BackgroundColor3 = if won then gold else S.style.colors.ink:Lerp(S.style.colors.panel, 0.75)
			end
		end)
		if won then
			S.style:Pop(star, 1.6)
		end
	end
	local gone, names = {}, {}
	for _, p in r.parts do
		if not p.left then
			gone[p.model] = true
			table.insert(names, p.name)
		end
	end
	local list = {}
	for _, p in ui.all do
		table.insert(list, { part = p.part, home = p.home, clear = p.clear, gone = gone[p.model] })
	end
	ui.home.Draw(list, table.concat(names, " "))
	ui.lost.Text = if #names == 0 then "Every part came home." else `{r.whole}% came home. Lost on the way:\n` .. table.concat(names, "\n")
	ui.card.Visible = true
	S.style:Pop(ui.card, 1.1)
	if S.feel then
		S.feel:Cue(if r.stars > 1 then "finish" elseif r.stars == 1 then "gate" else "fail")
	end
end

-- Every frame --------------------------------------------------------------------
local function rootOf(): BasePart?
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end
local function flies(): boolean
	return state ~= nil and state.pilot == player.UserId
end
local function middle(): CFrame
	-- The floor stands `high` studs above the ground the wheels touch.
	return S.base * CFrame.new(0, S.high, 0)
end
local function follow(dt: number)
	local s = state
	local late = math.min(0.4, os.clock() - seen)
	local quick = 1 - math.exp(-dt * 7)
	local x = s.x + s.vx * late
	at.x += s.vx * dt
	at.x += (x - at.x) * quick * 0.5
	if math.abs(x - at.x) > 60 then
		at.x = x
	end
	at.y += (math.max(0, s.y + s.vy * late) - at.y) * quick
	at.side += (s.side - at.side) * quick
	at.heading += (s.heading - at.heading) * quick
	at.pitch += (s.pitch - at.pitch) * quick
	at.roll += (s.roll - at.roll) * quick
	at.speed = s.vx
	at.climb += (s.vy - at.climb) * quick
end
local function turnParts(dt: number)
	for _, spin in spins do
		local rpm = (state.rpm[spin.index] or 0) / 100
		spin.turn += rpm * dt * 26
		for _, piece in spin.parts do
			piece.part.CFrame = spin.at * CFrame.Angles(0, 0, spin.turn) * piece.offset
		end
	end
	for _, piece in wheels do
		piece.part.CFrame = piece.home * CFrame.new(0, (1 - state.gear) * S.high * 0.62, 0)
	end
end
-- On a tilted floor feet slide downhill.
local function slide(dt: number)
	local root = rootOf()
	local h = root and root.Parent and (root.Parent :: Instance):FindFirstChildOfClass("Humanoid")
	if not root or not h or h.Sit or root.Anchored or state.ground then
		return
	end
	local lean = if math.abs(at.roll) > 9 then (at.roll - math.sign(at.roll) * 9) / 30 else 0
	local dive = if math.abs(at.pitch) > 9 then (at.pitch - math.sign(at.pitch) * 9) / 22 else 0
	if lean == 0 and dive == 0 then
		return
	end
	local way = S.base:VectorToWorldSpace(Vector3.new(lean, 0, dive)) * 13 * dt
	local params = RaycastParams.new()
	params.FilterDescendantsInstances = { root.Parent :: Instance }
	params.FilterType = Enum.RaycastFilterType.Exclude
	if not workspace:Raycast(root.Position, way.Unit * 2.2, params) then
		root.CFrame += way
	end
end
local function look()
	local camera = workspace.CurrentCamera
	if not camera or not state then
		return
	end
	local base = middle()
	if report then
		-- Once around what is left of it.
		local turn = -0.9 + (os.clock() - S.stopped) * 0.05
		camera.CameraType = Enum.CameraType.Scriptable
		local eye = base * CFrame.Angles(0, turn, 0) * CFrame.new(-S.size * 0.35, S.size * 0.45, -S.size * 1.05)
		camera.CFrame = CFrame.lookAt(eye.Position, (base * CFrame.new(0, 2, 0)).Position) * CFrame.new(S.size * 0.26, 0, 0)
		return
	end
	if flies() and view == "inside" then
		camera.CameraType = Enum.CameraType.Scriptable
		S.mine = true
		-- Through the pilot's own eyes. The cockpit stands still around them, the
		-- land tilts, and the body is pressed into the seat and out of it.
		local k = 1 - math.exp(-(1 / 60) * 3)
		head.lean += (math.clamp(at.roll * 0.12, -4, 4) - head.lean) * k
		head.nod += (math.clamp(state.vy * 0.06, -1.6, 1.6) - head.nod) * k
		if os.clock() - head.since > 1.6 then
			head.yaw -= head.yaw * k * 0.8
			head.up -= head.up * k * 0.8
		end
		local jolt = shake * 0.01 + math.min(1, at.speed / 200) * 0.0012
		local t = os.clock()
		camera.CFrame = S.eye
			* CFrame.new(head.lean * 0.03, -head.nod * 0.03, 0)
			* CFrame.Angles(0, -math.rad(head.yaw), 0)
			* CFrame.Angles(math.rad(head.up - 9) + math.sin(t * 41) * jolt, 0, math.sin(t * 37) * jolt - math.rad(head.lean * 0.4))
		camera.FieldOfView = 74
		if t - (S.hid or 0) > 0.5 then
			S.hid = t
			S:Hide(true)
		end
		return
	elseif flies() and view == "outside" then
		camera.CameraType = Enum.CameraType.Scriptable
		-- It hangs behind the plane and stays level with the land, a little late.
		-- So one sees the nose rise, the wings bank and the whole plane swing.
		local k = 1 - math.exp(-(1 / 60) * 3.2)
		S.trail = S.trail or { pitch = 0, roll = 0, sink = 0 }
		local trail = S.trail
		local nose: number = at.pitch + (S.passing.extra or 0)
		trail.pitch += (nose - trail.pitch) * k
		trail.roll += (at.roll - trail.roll) * k
		trail.sink += (state.vy - trail.sink) * k
		local level = base
			* CFrame.Angles(0, 0, math.rad(at.roll - trail.roll * 0.12))
			* CFrame.Angles(-math.rad(nose - trail.pitch * 0.2), 0, 0)
		local eye = level * CFrame.new(-trail.roll * S.size * 0.008, S.size * (0.36 - math.clamp(trail.sink * 0.012, -0.16, 0.2)), S.size * 1.02)
		camera.CFrame = CFrame.lookAt(eye.Position, (level * CFrame.new(0, S.size * (trail.sink * 0.004 - 0.1), -S.size * 0.9)).Position, level.UpVector)
		S.mine = true
		local jolt = shake * 0.012
		camera.CFrame *= CFrame.Angles(math.sin(os.clock() * 41) * jolt, math.sin(os.clock() * 37) * jolt, 0)
		return
	elseif S.mine then
		S.mine = false
		camera.CameraType = Enum.CameraType.Custom
		camera.FieldOfView = 70
		S:Hide(false)
	end
	-- The horizon stays almost level, so the plane is what tilts.
	local ahead = camera.CFrame.LookVector:Dot(base.LookVector)
	local across = camera.CFrame.LookVector:Dot(base.RightVector)
	local lean = math.rad(at.roll * ahead - at.pitch * across) * 0.72
	S.lean = lean
	local jolt = shake * 0.012
	camera.CFrame *= CFrame.Angles(math.sin(os.clock() * 41) * jolt, math.sin(os.clock() * 37) * jolt, lean)
end
local people = 0
local function numbers()
	local s = state
	local through = if flies() and view == "inside" and not report then true else nil
	if player:GetAttribute("EyesAhead") ~= through then
		player:SetAttribute("EyesAhead", through)
	end
	local way = math.clamp(at.x / plan.distance, 0, 1)
	ui.done.Size = UDim2.fromScale(way, 1)
	ui.mark.Position = UDim2.fromScale(way, 0.5)
	ui.mark.Rotation = -math.clamp(s.vy * 1.6, -40, 40)
	local left = math.max(0, plan.strips[#plan.strips].at - at.x) / math.max(60, s.vx)
	ui.left.Text = if s.phase == "flying" then math.ceil(left) .. " s" else ""
	local flying = flies() and not report
	-- Real levers in the cockpit need no second ones on the screen, thumbs do.
	ui.dash.frame.Visible = flying and (#S.screens == 0 or view == "outside") or S.glass ~= nil
	ui.side.frame.Visible = flying and (#moves == 0 or UserInputService.TouchEnabled)
	-- Until it flies the keys stand there, afterwards the hands know them.
	ui.keys.frame.Visible = flying and #moves > 0 and not UserInputService.TouchEnabled and s.phase ~= "parked" and (#S.screens == 0 or s.phase ~= "flying")
	local under = s.phase ~= "parked" and not report
	-- The map in the cockpit shows the way already.
	ui.way.frame.Visible = under and not (flying and view == "inside" and #S.screens > 0)
	ui.chart.frame.Visible = under and (view == "outside" or not flying or next(marks) ~= nil)
	local row = S.cfg.checks[(s.checked or 0) + 1]
	local due = flying and s.phase == "parked" and not s.halt and row ~= nil and row.spot == ""
	ui.check.Visible = due
	if due then
		ui.check.Text = row["do"]
	end
	-- Where everybody is, a few times a second.
	if os.clock() - people > 0.12 then
		people = os.clock()
		for _, p in Players:GetPlayers() do
			local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") and p:GetAttribute("Aboard") then
				ui.plan.Dot(p, root.Position, if p == player then Color3.fromRGB(255, 214, 66) else chalk, if p == player then 11 else 9)
			else
				ui.plan.Clear(p)
			end
		end
	end
	if not flying and not S.glass then
		return
	end
	local stall: number = S.cfg.stall
	ui.speed.Set(s.vx, tostring(math.round(s.vx)), if s.vx < stall and s.phase == "flying" then red else nil)
	ui.height.Set(s.y, tostring(math.round(s.y)), if s.y < 60 and s.vy < -14 then red else nil)
	ui.horizon.Set(at.pitch + (S.passing.extra or 0), at.roll)
	if ui.power then
		local rpm = 0
		for i, v in s.rpm do
			rpm += v / #s.rpm
			ui.lamps[i].Set(if s.on[i] == 2 then (if os.clock() % 0.6 < 0.3 then red else nil) elseif s.on[i] == 1 then green else nil)
		end
		ui.power.Set(rpm)
		ui.fuel.Set(s.fuel, tostring(math.ceil(s.fuel)), if s.fuel < 20 then red else nil)
		ui.slow.Set(if s.stall and os.clock() % 0.4 < 0.2 then red else nil)
		ui.down.Set(if s.gear > 0.95 then green elseif s.gear > 0.05 then amber else nil)
	end
	ui.levers.throttle.Set(hand or s.throttle)
	ui.levers.gear.Set(1 - s.wheels)
	ui.levers.flaps.Set(1 - s.flaps)
	local base: Color3 = S.style.colors.panel:Lerp(S.style.colors.ink, 0.16)
	ui.brake.Text = if s.brake then "Brake on" else "Brake"
	ui.brake:SetAttribute("Tone", if s.brake then red else base)
	for i, b in ui.engines do
		b:SetAttribute("Tone", if s.on[i] == 2 then red elseif s.on[i] == 1 then green else base)
	end
end
local function send(dt: number)
	local wanted = (keys.up - keys.down) * dt * 0.7
	if wanted ~= 0 then
		push((hand or state.throttle) + wanted)
	end
	local now = os.clock()
	if hand and now - lastHand > 0.16 then
		lastHand = now
		if math.abs(hand - state.throttle) > 0.01 then
			S.net:Request("deck", { what = "throttle", value = hand })
		elseif wanted == 0 then
			hand = nil
		end
	end
	local move = if S.controls then S.controls:GetMoveVector() else Vector3.zero
	local x = math.clamp(math.round(move.X * 5) / 5, -1, 1)
	local y = math.clamp(math.round(-move.Z * 5) / 5, -1, 1)
	local changed = x ~= sentStick.x or y ~= sentStick.y
	if changed and now - lastStick > 0.12 then
		lastStick = now
		sentStick.x, sentStick.y = x, y
		S.net:Request("stick", { x = x, y = y })
	end
end
local bound = false
local function bind(on: boolean)
	if bound == on then
		return
	end
	bound = on
	local function lever(name: string, what: () -> (), ...: Enum.KeyCode)
		if on then
			actions:BindAction("Deck" .. name, function(_, began)
				if began == Enum.UserInputState.Begin then
					what()
				end
				return Enum.ContextActionResult.Sink
			end, false, ...)
		else
			actions:UnbindAction("Deck" .. name)
		end
	end
	lever("Gear", function()
		S:Pull("gear")
	end, Enum.KeyCode.G, Enum.KeyCode.ButtonX)
	lever("Flaps", function()
		S:Pull("flaps")
	end, Enum.KeyCode.F, Enum.KeyCode.ButtonY)
	lever("Brake", function()
		S:Pull("brake")
	end, Enum.KeyCode.B, Enum.KeyCode.ButtonB)
	if S.cfg.view ~= "inside" then
		lever("View", function()
			view = if view == "outside" then "inside" else "outside"
		end, Enum.KeyCode.V, Enum.KeyCode.DPadUp)
	end
	if #S.cfg.checks > 0 then
		lever("Check", check, Enum.KeyCode.R, Enum.KeyCode.ButtonR1)
	end
	local numbered = { Enum.KeyCode.One, Enum.KeyCode.Two, Enum.KeyCode.Three, Enum.KeyCode.Four, Enum.KeyCode.Five, Enum.KeyCode.Six }
	for i = 1, S.cfg.engines do
		lever("Engine" .. i, function()
			ask("engine", i)
		end, numbered[i])
	end
	local pair: { [string]: { Enum.KeyCode } } = { up = { Enum.KeyCode.E, Enum.KeyCode.ButtonR2 }, down = { Enum.KeyCode.Q, Enum.KeyCode.ButtonL2 } }
	local touched = keys :: { [string]: number }
	for name, list in pair do
		touched[name] = 0
		if on then
			actions:BindAction("Deck" .. name, function(_, began)
				touched[name] = if began == Enum.UserInputState.Begin then 1 else 0
				return Enum.ContextActionResult.Sink
			end, false, table.unpack(list))
		else
			actions:UnbindAction("Deck" .. name)
		end
	end
	if on and not S.told and not UserInputService.TouchEnabled and S.notify then
		-- Once is enough, whoever flies alone sits down often.
		S.told = true
		S.notify:Show(if S.cfg.view == "inside" then "Right mouse button looks around" else "WASD steers, E and Q throttle, G wheels, F flaps, B brake, V view", "info")
	end
end

-- A sign on the plan where something is wrong, `size` in pixels.
function S:Mark(id: any, position: Vector3, sign: string, color: Color3, share: number)
	marks[id] = true
	if ui.plan and S.aboard then
		ui.plan.Mark(id, position, sign, color, share, if ui.chart.scale < 0.7 then 22 else 28)
	end
end
function S:Unmark(id: any)
	marks[id] = nil
	if ui.plan then
		ui.plan.Clear(id)
	end
end
-- Folds a model of the deck up around its inner edge, 0 puts it back.
function S:Bend(name: string, degrees: number)
	local pieces = S.parts and S.parts[name]
	if not pieces or #pieces == 0 then
		return
	end
	local edge: Vector3? = nil
	for _, piece in pieces do
		local x = S.base:PointToObjectSpace(piece.home.Position)
		if not edge or math.abs(x.X) < math.abs(edge.X) then
			edge = x
		end
	end
	local hinge = S.base * CFrame.new(edge :: Vector3)
	local side = math.sign((edge :: Vector3).X)
	local turn = hinge * CFrame.Angles(0, 0, math.rad(degrees) * side) * hinge:Inverse()
	for _, piece in pieces do
		piece.part.CFrame = turn * piece.home
	end
end
-- The bridge to the terminal turns away once the door is closed.
local bridges: { any } = {}
local function swing(dt: number, done: boolean?)
	local off = state ~= nil and ((state.checked or 0) > 0 or state.phase ~= "parked")
	for _, b in bridges do
		local goal = if off then 1 else 0
		if b.now == goal then
			continue
		end
		b.now = if done then goal else math.clamp(b.now + (if off then dt else -dt) / b.seconds, 0, 1)
		local turn = b.hinge * CFrame.Angles(0, -math.rad(b.turn) * (b.now * b.now * (3 - 2 * b.now)), 0) * b.hinge:Inverse()
		for _, piece in b.list do
			piece.part.CFrame = turn * piece.home
		end
	end
end
-- What leaves the plane tumbles away behind it.
local function lose(name: string)
	local pieces = S.parts[name]
	if not pieces then
		return
	end
	local first = pieces[1].home
	local copies = {}
	for i, piece in pieces do
		if i <= 26 then
			local copy = piece.part:Clone()
			copy:ClearAllChildren()
			copy.Transparency = piece.clear
			copy.CanCollide, copy.CanQuery = false, false
			copy.Parent = workspace
			table.insert(copies, { part = copy, offset = first:ToObjectSpace(piece.home) })
		end
	end
	local from = os.clock()
	local out = S.base:PointToObjectSpace(first.Position)
	task.spawn(function()
		while true do
			local t = os.clock() - from
			if t > 2.6 then
				break
			end
			local speed = if state then state.vx else 40
			local way = Vector3.new(math.sign(out.X) * 14 * t, 9 * t - 15 * t * t, math.min(speed, 110) * 0.35 * t + speed * 0.3 * t * t)
			local spot = (S.base * CFrame.new(out + way)) * S.base.Rotation:Inverse() * first.Rotation * CFrame.Angles(t * 3.1, t * 1.7, t * 4.3)
			for _, c in copies do
				c.part.CFrame = spot * c.offset
			end
			RunService.RenderStepped:Wait()
		end
		for _, c in copies do
			c.part:Destroy()
		end
	end)
end
-- The plan without what is already gone.
local function chart()
	local list, names = {}, {}
	for _, p in ui.all do
		table.insert(list, { part = p.part, home = p.home, clear = p.clear, gone = S.missing[p.model] })
	end
	for name in S.missing do
		table.insert(names, name)
	end
	table.sort(names)
	ui.plan.Draw(list, table.concat(names, " "))
end
local function hum()
	-- Wind and engines are one endless sound of Roblox that rises with the speed.
	-- Unproven: nobody has heard it in Studio yet.
	local sound = Instance.new("Sound")
	sound.Name = "Wind"
	sound.SoundId = "rbxasset://sounds/action_falling.mp3"
	sound.Looped = true
	sound.Volume = 0
	sound.Parent = SoundService
	S.wind = sound
end
-- The land takes over from the map, at once or when the plane begins to roll.
local function depart()
	S.away = true
	swing(0, true)
	S.passing:Open({ at = S.base, high = S.high, strips = plan.strips, distance = plan.distance, keep = { S.cfg.deck } })
end
-- Levers and the wheel follow the numbers, a click on a lever moves it.
-- Screens and printed panels of the cockpit, all from the same numbers.
local shown = 0
local function screens()
	local camera = workspace.CurrentCamera
	local near = camera and (camera.CFrame.Position - S.eye.Position).Magnitude < 40
	local now = os.clock()
	if not near or now - shown < (if flies() then 1 / 24 else 0.25) then
		return
	end
	shown = now
	local s = state
	local awake = #S.cfg.checks == 0 or (s.checked or 0) > 0 or s.phase ~= "parked"
	for _, lamp in S.lamps do
		lamp.light.Brightness = if awake then lamp.bright else lamp.bright * 0.25
	end
	local notes, tasks = {}, {}
	for i, v in s.on do
		if v == 2 then
			table.insert(notes, { text = `ENGINE {i} FAILED`, tone = "red" })
		end
	end
	if s.stall then
		table.insert(notes, { text = "TOO SLOW, NOSE DOWN", tone = "red" })
	end
	if s.fuel < 20 then
		table.insert(notes, { text = "FUEL LOW", tone = if s.fuel < 8 then "red" else "amber" })
	end
	if s.phase == "flying" and s.wheels < 0.5 and s.y < 160 and s.vy < 0 then
		table.insert(notes, { text = "WHEELS ARE UP", tone = "amber" })
	end
	for _, name in S.gone do
		table.insert(notes, { text = string.upper(name) .. " LOST", tone = "amber" })
	end
	-- Before the start the list of the game, in the air what always counts.
	if s.phase == "parked" and #S.cfg.checks > 0 then
		for i, row in S.cfg.checks do
			table.insert(tasks, { text = row.name, done = (s.checked or 0) >= i })
		end
		table.insert(tasks, { text = "Throttle", done = s.throttle > 0.2 })
	elseif s.phase == "landed" or s.phase == "stopped" then
		tasks = { { text = "On the ground", done = true }, { text = "Throttle off", done = s.throttle < 0.1 }, { text = "Brake to a stop", done = s.vx < 3 } }
	else
		local coming = false
		for _, place in S.places do
			local wanted = place.last or place.stop and s.fuel < 60
			-- Above the runway itself it still is a landing, until somebody goes around.
			local ahead = place.at > at.x or s.phase == "flying" and s.y < 60 and s.vy < 3 and place.at + place.length > at.x
			coming = coming or wanted and ahead and place.at - at.x < 4500
		end
		if coming then
			tasks = { { text = "Flaps out", done = s.flaps > 0.4 }, { text = "Wheels down", done = s.gear > 0.95 }, { text = "Slow and level", done = s.vx < S.cfg.stall * 1.6 and math.abs(s.roll) < 6 } }
		else
			tasks = { { text = "Off the ground", done = s.phase == "flying" }, { text = "Wheels up", done = s.wheels < 0.5 }, { text = "Flaps in", done = s.flaps < 0.1 } }
		end
	end
	local due = 0
	for i, t in tasks do
		if not t.done and due == 0 then
			due = i
		end
	end
	local stall: number = S.cfg.stall
	local data = {
		speed = s.vx, height = at.y, climb = at.climb, pitch = at.pitch, roll = at.roll, heading = at.heading,
		power = s.rpm, on = s.on, fuel = s.fuel, gear = s.gear, flaps = s.flaps, brake = s.brake, throttle = s.throttle,
		x = at.x, side = at.side, places = S.places, rough = S.storms, warnings = notes, list = tasks, now = due, awake = awake, stall = s.stall,
		mode = if s.phase == "parked" then "PARKED" elseif s.phase ~= "flying" then "ROLL" elseif at.climb > 6 then "CLIMB" elseif at.climb < -6 then "DESCENT" else "CRUISE",
		advice = if s.stall then "NOSE DOWN" elseif s.phase == "flying" or s.phase == "stopped" then "" elseif s.phase == "landed" then (if s.vx > 3 then "BRAKE" else "") elseif s.vx > stall * 1.12 then "PULL UP" elseif s.vx > 20 then "FULL POWER" else "",
	}
	for _, screen in S.screens do
		screen.Set(data)
	end
end
-- Hangs one of them where the layout of the cockpit says.
local function mount(deck: Instance, floor: BasePart)
	local origin = floor.CFrame * CFrame.new(0, floor.Size.Y / 2, 0)
	for i, row in S.cfg.screens do
		local pane = Instance.new("Part")
		pane.Name = "Screen" .. i
		pane.Anchored, pane.CanCollide, pane.CanQuery, pane.CanTouch, pane.CastShadow = true, false, false, false, false
		pane.Size = Vector3.new(row.wide, row.tall, 0.04)
		pane.Color = Color3.fromRGB(12, 14, 16)
		pane.Transparency = if row.show == "glass" then 1 else 0
		pane.CFrame = origin * CFrame.new(row.at[1], row.at[2], row.at[3]) * CFrame.Angles(0, math.pi - math.rad(row.turn), 0) * CFrame.Angles(math.rad(row.tilt), 0, 0)
		pane.Parent = deck
		local options: any = { density = row.density, stall = S.cfg.stall, engines = S.cfg.engines }
		if row.show == "glass" then
			-- Its lines lie on the real horizon, seen from the seat.
			local eye = pane.CFrame:PointToObjectSpace(S.eye.Position)
			options.far, options.level = math.max(0.5, -eye.Z), 0.5 - eye.Y / row.tall
		end
		local screen: any = S.panes:Make(pane, row.show, options)
		table.insert(S.screens, screen)
	end
	for i, row in S.cfg.lights do
		local base = Instance.new("Part")
		base.Name = "CabinLight" .. i
		base.Anchored, base.CanCollide, base.CanQuery, base.CanTouch, base.CastShadow = true, false, false, false, false
		base.Size, base.Transparency = Vector3.one * 0.2, 1
		base.CFrame = origin * CFrame.new(row.at[1], row.at[2], row.at[3])
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness, light.Shadows = Color3.fromHex(row.color), row.range, row.bright, false
		light.Parent = base
		base.Parent = deck
		table.insert(S.lamps, { light = light, bright = row.bright })
	end
end
local function animate(dt: number)
	local s = state
	local k = 1 - math.exp(-dt * 9)
	local move = if S.controls and flies() and not report then S.controls:GetMoveVector() else Vector3.zero
	for _, m in moves do
		local to = if m.by == "turn" then move.X
			elseif m.by == "pull" then -move.Z
			elseif m.by == "throttle" then (hand or s.throttle)
			elseif m.by == "gear" then 1 - s.wheels
			elseif m.by == "flaps" then s.flaps
			else (if s.brake then 1 else 0)
		m.now += (to - m.now) * k
		-- Two rows may move the same part, like a wheel that turns and slides.
		m.group.move *= if m.way == "slide" then CFrame.new(0, 0, m.most * 0.1 * m.now)
			elseif m.way == "spin" then CFrame.Angles(0, 0, -math.rad(m.most * m.now))
			else CFrame.Angles(-math.rad(m.most * m.now), 0, 0)
	end
	for _, m in moves do
		local g = m.group
		if g.move then
			for _, piece in g.list do
				piece.part.CFrame = g.hub * g.move * piece.offset
			end
			g.move = nil
		end
	end
end
function S:Hide(on: boolean)
	local character = player.Character
	for _, part in if character then character:GetDescendants() else {} do
		if part:IsA("BasePart") or part:IsA("Decal") then
			-- What lies under a mesh in the hand stays hidden.
			part.LocalTransparencyModifier = if on or part:GetAttribute("Covered") then 1 else 0
		end
	end
end
local function aboard(on: boolean)
	ui.gui.Enabled = on
	if on then
		S.away = false
		if not S.cfg.stay or state and (state.phase ~= "parked" or state.x > 30) then
			depart()
		end
		for _, old in ui.stops do
			old:Destroy()
		end
		table.clear(ui.stops)
		for _, s in plan.strips do
			local last = s == plan.strips[#plan.strips]
			local stop = frame(ui.line, "Stop", if last then UDim2.fromOffset(22, 22) else UDim2.fromOffset(4, 12), UDim2.fromScale(math.clamp(s.at / plan.distance, 0, 1), 0.5), Vector2.new(0.5, 0.5))
			stop.BackgroundColor3 = if last then green else amber
			if last and S.style:Painted() then
				stop.BackgroundTransparency = 1
				S.style:Badge(stop, "flag", green:Lerp(Color3.new(), 0.25))
			end
			table.insert(ui.stops, stop)
		end
		if not S.wind.Playing then
			S.wind:Play()
		end
	else
		S.passing:Close()
		S.wind:Stop()
		player:SetAttribute("EyesAhead", nil)
		report = nil
		ui.card.Visible = false
		bind(false)
		local camera = workspace.CurrentCamera
		if camera then
			camera.CameraType = Enum.CameraType.Custom
			camera.FieldOfView = 70
		end
		S:Hide(false)
		S.mine = false
	end
	S.aboard = on
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	view = cfg.view
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	S.gauges = ctx.systems["ui/gauges"]
	S.paint = ctx.systems["ui/paint"]
	S.passing = ctx.systems["world/passing"]
	S.notify = ctx.systems["ui/notify"]
	-- With a speaker called Tower the radio has a voice.
	S.radio = ctx.systems["audio/voice"]
	S.feel = ctx.systems["fx/feel"]
	S.panes = ctx.systems["vehicle/screens"]
	S.world = ctx.world
	S.screens, S.lamps, S.places, S.storms, S.gone = {}, {}, {}, {}, {}
	S.aboard, S.mine, S.stopped, S.missing = false, false, 0, {}
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "deck-state" then
			state, seen = d, os.clock()
		elseif topic == "deck-plan" then
			-- Only the name of the end has changed: the land stays as it is.
			local same = plan ~= nil and plan.flight == d.flight and #plan.strips == #d.strips and plan.strips[#plan.strips].at == d.strips[#d.strips].at
			plan = d
			S.places, S.storms = {}, {}
			for _, patch in S.cfg.rough do
				table.insert(S.storms, { from = patch.from / 100 * d.distance, to = patch.to / 100 * d.distance })
			end
			for i, strip in d.strips do
				table.insert(S.places, { name = strip.name or "Runway", at = strip.at, length = strip.length, stop = strip.stop, last = i == #d.strips })
			end
			if S.ready and not (same and S.aboard) then
				aboard(true)
			end
		elseif topic == "deck-left" then
			-- Stepped out again at the gate: no instruments out there.
			if S.aboard then
				aboard(false)
			end
			plan = nil
		elseif topic == "deck-home" then
			if S.aboard then
				aboard(false)
			end
			if next(S.missing) then
				S.missing = {}
				table.clear(S.gone)
				chart()
			end
			plan, state = nil, nil
			at.x, at.y, at.side, at.heading, at.pitch, at.roll, at.speed, at.climb = 0, 0, 0, 0, 0, 0, 0, 0
			for _, piece in wheels do
				piece.part.CFrame = piece.home
			end
		elseif topic == "deck-lost" and S.aboard then
			lose(d.model)
			S.missing[d.model] = true
			table.insert(S.gone, d.name)
			chart()
			if S.notify then
				S.notify:Show(d.name .. " is gone!", "info")
			end
			if S.feel then
				S.feel:Cue("alert")
			end
			shake = 1.4
		elseif topic == "deck-touch" and S.aboard then
			shake = math.clamp(d.jolt / 7, 0.3, 4)
			if S.feel then
				S.feel:Cue(if d.grade == "soft" then "gate" elseif d.grade == "firm" then "step" else "hurt")
			end
		elseif topic == "deck-kick" and S.aboard then
			shake = math.max(shake, math.abs(d.roll) / 14)
			if S.feel then
				S.feel:Cue("step")
			end
		elseif topic == "deck-up" and S.aboard then
			if S.notify then
				S.notify:Show("She flies!", "info")
			end
			if S.feel then
				S.feel:Cue("gate")
			end
		elseif topic == "deck-tower" and S.aboard and S.radio and S.radio:Knows("Tower") then
			S.radio:Say("Tower", d.text)
		elseif topic == "deck-tower" and S.aboard and S.notify then
			S.notify:Show(d.text, "info")
		elseif topic == "deck-fell" then
			falling = d.back
			if S.notify then
				S.notify:Show("Overboard! Your parachute brings you back", "info")
			end
		elseif topic == "deck-report" then
			S.stopped = os.clock()
			show(d)
		end
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local deck = map:WaitForChild(S.cfg.deck)
	local floor = deck:WaitForChild("Floor") :: BasePart
	local area: any = nil
	for _, room in S.world.rooms do
		if room.id == S.cfg.deck then
			area = room.area
		end
	end
	S.high = math.max(2, area.height)
	S.size = math.max(area.width, area.depth)
	S.base = CFrame.new(floor.Position.X, floor.Position.Y + floor.Size.Y / 2 - S.high, floor.Position.Z)
	S.parts = {}
	for i, placed in area.set or {} do
		local list = {}
		for _, part in deck:GetChildren() do
			if part:IsA("BasePart") and part.Name:match("^Set" .. (i - 1) .. "_P") then
				table.insert(list, { part = part, home = part.CFrame, clear = part.Transparency })
			end
		end
		if placed.model == S.cfg.spin and #list > 0 then
			-- It turns around the middle of its model.
			local hub = CFrame.new((floor.CFrame * CFrame.new(placed.at[1], floor.Size.Y / 2 + placed.y, placed.at[2])).Position)
			for _, piece in list do
				piece.offset = hub:ToObjectSpace(piece.home)
			end
			table.insert(spins, { parts = list, at = hub, turn = 0, index = #spins + 1 })
		elseif placed.model == S.cfg.wheels then
			for _, piece in list do
				table.insert(wheels, piece)
			end
		end
		if not S.parts[placed.model] then
			S.parts[placed.model] = list
		else
			for _, piece in list do
				table.insert(S.parts[placed.model], piece)
			end
		end
	end
	local where = map:FindFirstChild("Spot_" .. S.cfg.wheel, true) :: BasePart
	-- Eyes of somebody who sits there.
	S.eye = where.CFrame * CFrame.new(0, 1.15, 0.1)
	if S.cfg.panel ~= "" then
		local spot = map:FindFirstChild("Spot_" .. S.cfg.panel, true) :: BasePart
		local wide: number = S.cfg.panelWide
		local glass = Instance.new("Part")
		glass.Name = "Instruments"
		glass.Anchored, glass.CanCollide, glass.CanQuery, glass.CanTouch = true, false, false, false
		glass.Size = Vector3.new(wide, wide * 172 / 572, 0.06)
		glass.Color = Color3.fromRGB(16, 17, 19)
		glass.CFrame = spot.CFrame * CFrame.Angles(math.rad(S.cfg.panelTilt), 0, 0)
		glass.Parent = deck
		local screen = Instance.new("SurfaceGui")
		screen.Name = "InstrumentScreen"
		screen.Adornee = glass
		screen.Face = Enum.NormalId.Front
		screen.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize
		screen.CanvasSize = Vector2.new(572, 172)
		screen.LightInfluence = 0.35
		screen.ResetOnSpawn = false
		screen.Parent = player:WaitForChild("PlayerGui")
		S.glass = screen
	end
	for _, row in S.cfg.aside do
		local place = map:WaitForChild(row.area)
		local ground = place:WaitForChild("Floor") :: BasePart
		local found = false
		for _, room in S.world.rooms do
			for i, placed in if room.id == row.area then room.area.set or {} else {} do
				if placed.model ~= row.part then
					continue
				end
				found = true
				local spot = ground.CFrame * CFrame.new(placed.at[1], ground.Size.Y / 2 + (placed.y or 0), placed.at[2]) * CFrame.Angles(0, -math.rad(placed.turn or 0), 0)
				local bridge = { hinge = spot * CFrame.new(row.hinge[1], row.hinge[2], row.hinge[3]), turn = row.turn, seconds = row.seconds, now = 0, list = {} }
				for _, part in place:GetChildren() do
					if part:IsA("BasePart") and part.Name:match("^Set" .. (i - 1) .. "_P") then
						table.insert(bridge.list, { part = part, home = part.CFrame })
					end
				end
				table.insert(bridges, bridge)
			end
		end
		assert(found, `vehicle/deck cannot find {row.part} in {row.area}`)
	end
	mount(deck, floor)
	local groups: { [string]: any } = {}
	for _, row in S.cfg.moves do
		local group = groups[row.part]
		if not group then
			local list = assert(S.parts[row.part], "vehicle/deck cannot find the part " .. row.part)
			for _, placed in area.set do
				if placed.model == row.part then
					local hub = floor.CFrame * CFrame.new(placed.at[1], floor.Size.Y / 2 + placed.y, placed.at[2]) * CFrame.Angles(0, -math.rad(placed.turn or 0), 0)
					group = { list = {}, hub = hub, move = nil }
					for _, piece in list do
						table.insert(group.list, { part = piece.part, offset = hub:ToObjectSpace(piece.home) })
					end
				end
			end
			groups[row.part] = group
		end
		if row.by ~= "turn" and row.by ~= "pull" then
			for _, piece in group.list do
				local click = Instance.new("ClickDetector")
				click.MaxActivationDistance = 9
				click.Parent = piece.part
				click.MouseClick:Connect(function()
					if not flies() or not state then
						return
					elseif row.by == "throttle" then
						push(if state.throttle > 0.95 then 0 else state.throttle + 0.25)
					else
						S:Pull(row.by)
					end
				end)
			end
		end
		table.insert(moves, { group = group, by = row.by, way = row.way, most = row.most, now = 0 })
	end
	for i, row in S.cfg.checks do
		for _, piece in if row.spot == "" and S.parts[row.part] then S.parts[row.part] else {} do
			local click = Instance.new("ClickDetector")
			click.MaxActivationDistance = 9
			click.Parent = piece.part
			click.MouseClick:Connect(function()
				if state and state.checked == i - 1 then
					check()
				end
			end)
		end
	end
	UserInputService.InputChanged:Connect(function(input: InputObject, taken: boolean)
		local drag = input.UserInputType == Enum.UserInputType.Touch and not taken
			or input.UserInputType == Enum.UserInputType.MouseMovement and UserInputService:IsMouseButtonPressed(Enum.UserInputType.MouseButton2)
		if S.aboard and drag and view == "inside" and flies() then
			head.yaw = math.clamp(head.yaw + input.Delta.X * 0.25, -120, 120)
			head.up = math.clamp(head.up - input.Delta.Y * 0.2, -50, 45)
			head.since = os.clock()
		end
	end)
	build()
	hum()
	task.spawn(function()
		local module = player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 10)
		if module then
			S.controls = (require(module) :: any):GetControls()
		end
	end)
	S.ready = true
	if plan then
		aboard(true)
	end
	RunService:BindToRenderStep("RisebrickDeck", Enum.RenderPriority.Camera.Value + 2, function(dt: number)
		if not S.away then
			swing(dt)
		end
		if not S.aboard or not state or not plan then
			return
		end
		follow(dt)
		falling = math.max(0, falling - dt)
		shake = math.max(0, shake - dt * 2.4) + (if state.slip > 0 then dt * 2.4 + 0.02 * state.slip else 0)
		if state.stall then
			shake = math.max(shake, 0.5)
		end
		if not S.away and state.phase ~= "parked" then
			depart()
		end
		if S.away then
			S.passing:Draw(at, dt)
		end
		for _, m in moves do
			m.group.move = CFrame.identity
		end
		animate(dt)
		turnParts(dt)
		slide(dt)
		bind(flies() and not report)
		if flies() then
			send(dt)
		else
			hand = nil
		end
		numbers()
		if #S.screens > 0 then
			screens()
		end
		look()
		local rpm = 0
		for _, v in state.rpm do
			rpm += v / 100 / #state.rpm
		end
		S.wind.Volume = math.clamp(rpm * 0.18 + at.speed / 900, 0, 0.45)
		S.wind.PlaybackSpeed = 0.55 + rpm * 0.35 + at.speed / 500
	end)
end
return S
