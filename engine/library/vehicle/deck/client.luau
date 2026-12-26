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
local at = { x = 0, y = 0, side = 0, heading = 0, pitch = 0, roll = 0, speed = 0 }
local seen = 0
local report: any = nil
local spins: { { parts: { any }, at: CFrame, turn: number, index: number } } = {}
local wheels: { any } = {}
local keys = { up = 0, down = 0 }
local view = "outside"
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
local function round(f: Instance, by: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, by)
	c.Parent = f
end
local green, red, amber = Color3.fromRGB(96, 214, 118), Color3.fromRGB(232, 74, 58), Color3.fromRGB(240, 176, 66)

local function ask(what: string, value: number)
	S.net:Ask("deck", { what = what, value = value }, function(ok)
		if ok then
			S.style:Act("press")
			return
		end
		S.style:Act("deny")
		if ui.levers[what] then
			S.style:Shake(ui.levers[what])
		end
	end)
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

local function button(parent: Instance, name: string, size: UDim2, position: UDim2, done: () -> ()): TextButton
	local b = Instance.new("TextButton")
	b.Name = name
	b.Size, b.Position = size, position
	b.TextSize = 15
	b.Text = name
	b.Parent = parent
	S.style:Button(b, false)
	b.Activated:Connect(function()
		done()
	end)
	return b
end
local function build()
	local style = S.style
	local gui = Instance.new("ScreenGui")
	gui.Name = "Deck"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	gui.Parent = player:WaitForChild("PlayerGui")
	ui.gui = gui
	-- The way: where from, where to, and what lies between.
	local way = frame(gui, "Way", UDim2.new(0.34, 0, 0, 34), UDim2.new(0.5, 0, 1, -10), Vector2.new(0.5, 1))
	local least = Instance.new("UISizeConstraint")
	least.MinSize, least.MaxSize = Vector2.new(230, 34), Vector2.new(430, 34)
	least.Parent = way
	style:Panel(way)
	local line = frame(way, "Line", UDim2.new(1, -96, 0, 6), UDim2.new(0, 16, 0.5, 0), Vector2.new(0, 0.5))
	line.BackgroundColor3 = style.colors.ink:Lerp(style.colors.panel, 0.65)
	round(line, 3)
	local done = frame(line, "Done", UDim2.fromScale(0, 1), UDim2.new())
	done.BackgroundColor3 = style.colors.accent
	round(done, 3)
	local mark = frame(line, "Mark", UDim2.fromOffset(12, 18), UDim2.fromScale(0, 0.5), Vector2.new(0.5, 0.5))
	mark.BackgroundColor3 = style.colors.ink
	round(mark, 4)
	ui.line, ui.done, ui.mark, ui.stops = line, done, mark, {}
	ui.left = words(way, "Left", UDim2.new(0, 66, 1, -10), UDim2.new(1, -72, 0, 5), 15, "value")

	-- The panel in front of the pilot.
	local dash = frame(gui, "Dash", UDim2.fromOffset(330, 92), UDim2.new(0.5, 0, 1, -50), Vector2.new(0.5, 1))
	style:Panel(dash, "main")
	ui.dash = dash
	local function dial(name: string, x: number): (TextLabel, Frame)
		local box = frame(dash, name, UDim2.fromOffset(94, 72), UDim2.fromOffset(x, 10))
		box.BackgroundTransparency = 1
		local top = words(box, "Title", UDim2.new(1, 0, 0, 15), UDim2.fromOffset(0, 0), 13, "soft")
		top.Text = name
		local value = words(box, "Value", UDim2.new(1, 0, 0, 34), UDim2.fromOffset(0, 16), 30, "value")
		local bar = frame(box, "Bar", UDim2.new(1, -8, 0, 7), UDim2.fromOffset(4, 58))
		bar.BackgroundColor3 = style.colors.ink:Lerp(style.colors.panel, 0.72)
		round(bar, 3)
		local fill = frame(bar, "Fill", UDim2.fromScale(0, 1), UDim2.new())
		round(fill, 3)
		return value, fill
	end
	ui.speed, ui.speedBar = dial("Speed", 10)
	ui.height, ui.heightBar = dial("Height", 226)
	-- Earth and sky the way the plane sees them.
	local glass = frame(dash, "Horizon", UDim2.fromOffset(104, 74), UDim2.fromOffset(113, 9))
	glass.BackgroundColor3 = Color3.fromRGB(94, 168, 214)
	-- Thin strips of ground, because Roblox does not cut off what is turned.
	local earth = {}
	for i = 1, 26 do
		local strip = frame(glass, "Earth", UDim2.new(0, 4, 0.5, 0), UDim2.new(0, (i - 1) * 4, 1, 0), Vector2.new(0, 1))
		strip.BackgroundColor3 = Color3.fromRGB(150, 98, 52)
		earth[i] = strip
	end
	local wing = frame(glass, "Wing", UDim2.fromOffset(54, 4), UDim2.fromScale(0.5, 0.5), Vector2.new(0.5, 0.5))
	wing.BackgroundColor3 = Color3.fromRGB(255, 236, 170)
	local nose = frame(glass, "Nose", UDim2.fromOffset(8, 8), UDim2.fromScale(0.5, 0.5), Vector2.new(0.5, 0.5))
	nose.BackgroundColor3 = Color3.fromRGB(255, 236, 170)
	ui.earth, ui.glass = earth, glass
	ui.sink = words(glass, "Sink", UDim2.new(1, -8, 0, 15), UDim2.fromOffset(4, 57), 13, "value")
	ui.sink.TextColor3 = Color3.new(1, 1, 1)
	-- A phone in the hand is low, there the panel is a strip, or it hides the plane.
	local eye = workspace.CurrentCamera
	local function fit()
		local low = eye.ViewportSize.Y < 500
		ui.tall = if low then 32 else 74
		dash.Size = UDim2.fromOffset(330, if low then 42 else 92)
		glass.Size, glass.Position = UDim2.fromOffset(104, ui.tall), UDim2.fromOffset(113, if low then 5 else 9)
		ui.sink.Visible = not low
		for _, box in { dash:FindFirstChild("Speed") :: any, dash:FindFirstChild("Height") :: any } do
			local title, value = box.Title, box.Value
			box.Position = UDim2.fromOffset(box.Position.X.Offset, if low then 5 else 10)
			box.Size = UDim2.fromOffset(94, if low then 32 else 72)
			title.Size, title.Position = if low then UDim2.fromOffset(44, 22) else UDim2.new(1, 0, 0, 15), UDim2.new()
			value.Size, value.Position = if low then UDim2.fromOffset(48, 22) else UDim2.new(1, 0, 0, 34), if low then UDim2.fromOffset(45, 0) else UDim2.fromOffset(0, 16)
			value.TextSize = if low then 20 else 30
			box.Bar.Size, box.Bar.Position = UDim2.new(1, -8, 0, if low then 5 else 7), UDim2.fromOffset(4, if low then 26 else 58)
		end
	end
	fit()
	eye:GetPropertyChangedSignal("ViewportSize"):Connect(fit)

	-- Levers at the right edge, above the jump button of a phone.
	local side = frame(gui, "Levers", UDim2.fromOffset(176, 214), UDim2.new(1, -12, 0.42, 0), Vector2.new(1, 0.5))
	style:Panel(side, "main")
	ui.side = side
	ui.levers = {}
	local slot = Instance.new("TextButton")
	slot.Name = "Throttle"
	slot.Size, slot.Position = UDim2.fromOffset(50, 148), UDim2.fromOffset(10, 32)
	slot.BackgroundColor3 = style.colors.ink:Lerp(style.colors.panel, 0.82)
	slot.Text = ""
	slot.AutoButtonColor = false
	slot.BorderSizePixel = 0
	round(slot, math.min(10, style.cfg.corner))
	slot.Parent = side
	local fuel = frame(slot, "Fill", UDim2.fromScale(1, 0), UDim2.fromScale(0, 1), Vector2.new(0, 1))
	fuel.BackgroundColor3 = style.colors.accent
	round(fuel, math.min(10, style.cfg.corner))
	local knob = frame(slot, "Knob", UDim2.new(1, 8, 0, 18), UDim2.fromScale(0.5, 1), Vector2.new(0.5, 0.5))
	knob.BackgroundColor3 = style.colors.ink
	round(knob, 5)
	ui.fill, ui.knob = fuel, knob
	local over = words(side, "Power", UDim2.fromOffset(60, 16), UDim2.fromOffset(5, 9), 13, "soft")
	over.Text = "Throttle"
	ui.tank = words(side, "Tank", UDim2.fromOffset(60, 16), UDim2.fromOffset(5, 193), 13, "value")
	local holding = false
	local function follow(input: any)
		local y = (input.Position.Y - slot.AbsolutePosition.Y) / math.max(1, slot.AbsoluteSize.Y)
		push(1 - y)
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
	for i, row in { { "gear", "Wheels" }, { "flaps", "Flaps" }, { "brake", "Brake" } } do
		ui.levers[row[1]] = button(side, row[2], UDim2.fromOffset(98, 42), UDim2.fromOffset(70, 10 + (i - 1) * 48), function()
			S:Pull(row[1])
		end)
	end
	ui.engines = {}
	local n: number = S.cfg.engines
	for i = 1, n do
		local wide = (98 - (n - 1) * 4) / n
		local b = button(side, tostring(i), UDim2.fromOffset(wide, 42), UDim2.fromOffset(70 + (i - 1) * (wide + 4), 160), function()
			ask("engine", i)
		end)
		ui.engines[i] = b
	end

	-- After the flight: what is still attached.
	local card = frame(gui, "Report", UDim2.fromOffset(372, 300), UDim2.new(1, -28, 0.5, 0), Vector2.new(1, 0.5))
	style:Panel(card, "main")
	card.Visible = false
	ui.card = card
	ui.title = words(card, "Title", UDim2.new(1, -32, 0, 40), UDim2.fromOffset(16, 14), 30, "title")
	ui.title.TextXAlignment = Enum.TextXAlignment.Left
	ui.line2 = words(card, "Line", UDim2.new(1, -32, 0, 40), UDim2.fromOffset(16, 100), 16, "body")
	ui.line2.TextXAlignment = Enum.TextXAlignment.Left
	ui.line2.TextYAlignment = Enum.TextYAlignment.Top
	ui.stars = {}
	for i = 1, 3 do
		local star = frame(card, "Star" .. i, UDim2.fromOffset(34, 34), UDim2.fromOffset(18 + (i - 1) * 42, 60))
		star.Size = UDim2.fromOffset(24, 24)
		round(star, 3)
		-- Two plates across each other make the points.
		local cross = frame(star, "Points", UDim2.fromScale(1, 1), UDim2.fromScale(0.5, 0.5), Vector2.new(0.5, 0.5))
		cross.Rotation = 45
		round(cross, 3)
		ui.stars[i] = star
	end
	local list = frame(card, "Parts", UDim2.new(1, -32, 0, 136), UDim2.fromOffset(16, 150))
	list.BackgroundTransparency = 1
	local grid = Instance.new("UIGridLayout")
	grid.CellSize, grid.CellPadding = UDim2.new(0.5, -4, 0, 24), UDim2.fromOffset(8, 4)
	grid.SortOrder = Enum.SortOrder.LayoutOrder
	grid.Parent = list
	ui.parts = list
end
local grades = { soft = "Soft as butter", firm = "A firm landing", hard = "That was hard", crash = "Nothing held" }
local function show(r: any)
	report = r
	ui.title.Text = if r.crashed then "Down the hard way" elseif r.reached then "You made it" else "Down in one piece"
	ui.line2.Text = `{r.place}. {grades[r.grade] or ""}, {r.sink} studs a second. {r.whole}% still attached.`
	for i, star in ui.stars do
		star.BackgroundColor3 = if i <= r.stars then amber else S.style.colors.ink:Lerp(S.style.colors.panel, 0.75)
		star.Points.BackgroundColor3 = star.BackgroundColor3
		if i <= r.stars then
			S.style:Pop(star, 1.6)
		end
	end
	for _, old in ui.parts:GetChildren() do
		if old:IsA("GuiObject") then
			old:Destroy()
		end
	end
	for i, p in r.parts do
		local row = frame(ui.parts, "Part", UDim2.new(), UDim2.new())
		row.LayoutOrder = i
		row.BackgroundTransparency = 1
		local dot = frame(row, "Dot", UDim2.fromOffset(12, 12), UDim2.fromScale(0, 0.5), Vector2.new(0, 0.5))
		dot.BackgroundColor3 = if p.left then green else red
		round(dot, 3)
		local l = words(row, "Name", UDim2.new(1, -20, 1, 0), UDim2.fromOffset(20, 0), 15, "body")
		l.TextXAlignment = Enum.TextXAlignment.Left
		l.Text = p.name .. (if p.left then "" else " is gone")
		l.TextTransparency = if p.left then 0 else 0.35
	end
	-- The card is as long as the list.
	ui.card.Size = UDim2.fromOffset(372, 164 + math.ceil(#r.parts / 2) * 28)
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
	if flies() and view == "outside" then
		camera.CameraType = Enum.CameraType.Scriptable
		local eye = base * CFrame.new(0, S.size * 0.44, S.size * 0.98)
		camera.CFrame = CFrame.lookAt(eye.Position, (base * CFrame.new(0, 0, -S.size * 0.9)).Position)
		S.mine = true
	elseif S.mine then
		S.mine = false
		camera.CameraType = Enum.CameraType.Custom
	end
	-- The horizon stays almost level, so the plane is what tilts.
	local ahead = camera.CFrame.LookVector:Dot(base.LookVector)
	local across = camera.CFrame.LookVector:Dot(base.RightVector)
	local lean = math.rad(at.roll * ahead - at.pitch * across) * 0.72
	S.lean = lean
	local jolt = shake * 0.012
	camera.CFrame *= CFrame.Angles(math.sin(os.clock() * 41) * jolt, math.sin(os.clock() * 37) * jolt, lean)
end
local function numbers()
	local s = state
	ui.done.Size = UDim2.fromScale(math.clamp(at.x / plan.distance, 0, 1), 1)
	ui.mark.Position = UDim2.fromScale(math.clamp(at.x / plan.distance, 0, 1), 0.5)
	ui.mark.Rotation = -math.clamp(s.vy * 1.6, -40, 40) + 90
	local left = math.max(0, plan.strips[#plan.strips].at - at.x) / math.max(60, s.vx)
	ui.left.Text = if s.phase == "flying" then math.ceil(left) .. " s" else ""
	local flying = flies() and not report
	ui.dash.Visible, ui.side.Visible = flying, flying
	if not flying then
		return
	end
	local stall: number = S.cfg.stall
	ui.speed.Text = tostring(math.round(s.vx))
	ui.speedBar.Size = UDim2.fromScale(math.clamp(s.vx / (S.cfg.cruise * 1.25), 0, 1), 1)
	ui.speedBar.BackgroundColor3 = if s.vx < stall then red elseif s.vx < stall * 1.15 then amber else green
	ui.height.Text = tostring(math.round(s.y))
	ui.heightBar.Size = UDim2.fromScale(math.clamp(s.y / S.cfg.ceiling, 0, 1), 1)
	ui.heightBar.BackgroundColor3 = if s.y < 60 and s.vy < -14 then red else S.style.colors.accent
	local slope = math.tan(math.rad(at.roll))
	for i, strip in ui.earth do
		strip.Size = UDim2.fromOffset(4, math.clamp(math.round(ui.tall * (0.5 - at.pitch * 0.023) + (i - 13.5) * 4 * slope), 0, ui.tall))
	end
	ui.sink.Text = if s.phase == "flying" then (if s.vy >= 0 then "+" else "") .. math.round(s.vy) else ""
	local throttle = hand or s.throttle
	ui.fill.Size = UDim2.fromScale(1, throttle)
	ui.knob.Position = UDim2.fromScale(0.5, 1 - throttle)
	ui.tank.Text = "Fuel " .. math.ceil(s.fuel)
	ui.tank.TextColor3 = if s.fuel < 20 then red else S.style.colors.ink
	local base: Color3 = S.style.colors.panel:Lerp(S.style.colors.ink, 0.12)
	ui.levers.gear.Text = if s.wheels > 0.5 then (if s.gear > 0.95 then "Wheels down" else "Wheels...") else "Wheels up"
	ui.levers.gear:SetAttribute("Tone", if s.gear > 0.95 then green elseif s.gear < 0.05 then base else amber)
	ui.levers.flaps.Text = "Flaps " .. math.round(s.flaps * 2)
	ui.levers.flaps:SetAttribute("Tone", if s.flaps > 0 then amber else base)
	ui.levers.brake.Text = if s.brake then "Brake on" else "Brake off"
	ui.levers.brake:SetAttribute("Tone", if s.brake then red else base)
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
	lever("View", function()
		view = if view == "outside" then "inside" else "outside"
	end, Enum.KeyCode.V, Enum.KeyCode.DPadUp)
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
	if on and not UserInputService.TouchEnabled and S.notify then
		S.notify:Show("WASD steers, E and Q throttle, G wheels, F flaps, B brake, V view", "info")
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
local function aboard(on: boolean)
	ui.gui.Enabled = on
	if on then
		S.passing:Open({ at = S.base, high = S.high, strips = plan.strips, distance = plan.distance, keep = { S.cfg.deck } })
		for _, old in ui.stops do
			old:Destroy()
		end
		table.clear(ui.stops)
		for _, s in plan.strips do
			local stop = frame(ui.line, "Stop", UDim2.fromOffset(5, 14), UDim2.fromScale(math.clamp(s.at / plan.distance, 0, 1), 0.5), Vector2.new(0.5, 0.5))
			stop.BackgroundColor3 = if s.kind == "runway" then green else amber
			round(stop, 2)
			table.insert(ui.stops, stop)
		end
		if not S.wind.Playing then
			S.wind:Play()
		end
	else
		S.passing:Close()
		S.wind:Stop()
		report = nil
		ui.card.Visible = false
		bind(false)
		local camera = workspace.CurrentCamera
		if camera then
			camera.CameraType = Enum.CameraType.Custom
		end
		S.mine = false
	end
	S.aboard = on
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	S.passing = ctx.systems["world/passing"]
	S.notify = ctx.systems["ui/notify"]
	S.feel = ctx.systems["fx/feel"]
	S.world = ctx.world
	S.aboard, S.mine, S.stopped = false, false, 0
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "deck-state" then
			state, seen = d, os.clock()
		elseif topic == "deck-plan" then
			plan = d
			if S.ready then
				aboard(true)
			end
		elseif topic == "deck-home" then
			if S.aboard then
				aboard(false)
			end
			plan, state = nil, nil
			at.x, at.y, at.side, at.heading, at.pitch, at.roll, at.speed = 0, 0, 0, 0, 0, 0, 0
			for _, piece in wheels do
				piece.part.CFrame = piece.home
			end
		elseif topic == "deck-lost" and S.aboard then
			lose(d.model)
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
		if not S.aboard or not state or not plan then
			return
		end
		follow(dt)
		falling = math.max(0, falling - dt)
		shake = math.max(0, shake - dt * 2.4) + (if state.slip > 0 then dt * 2.4 + 0.02 * state.slip else 0)
		if state.stall then
			shake = math.max(shake, 0.5)
		end
		S.passing:Draw(at, dt)
		turnParts(dt)
		slide(dt)
		bind(flies() and not report)
		if flies() then
			send(dt)
		else
			hand = nil
		end
		numbers()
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
