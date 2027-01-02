--!strict
-- Draws the map: flat coloured plates for what the ground is made of, marks above.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
type View = { frame: CanvasGroup, turn: Frame, land: Frame, over: Frame, pins: { [string]: any }, drawn: number, px: number }
local rows: { any } = {}
local marks: { any } = {}
local small: View? = nil
local big: View? = nil
local gui: ScreenGui
local strip: Frame? = nil
local letters: { any } = {}
local function frame(parent: Instance, name: string, size: UDim2, at: UDim2): Frame
	local one = Instance.new("Frame")
	one.Name = name
	one.Size, one.Position = size, at
	one.BorderSizePixel = 0
	one.BackgroundTransparency = 1
	one.Parent = parent
	return one
end
local function view(parent: Instance, name: string, size: UDim2): View
	local group = Instance.new("CanvasGroup")
	group.Name = name
	group.Size = size
	group.BackgroundColor3 = Color3.fromHex(S.cfg.ground)
	group.BorderSizePixel = 0
	group.Parent = parent
	local turn = frame(group, "Turn", UDim2.fromScale(1, 1), UDim2.fromScale(0.5, 0.5))
	turn.AnchorPoint = Vector2.new(0.5, 0.5)
	local land = frame(turn, "Land", UDim2.fromOffset(0, 0), UDim2.fromScale(0.5, 0.5))
	local over = frame(parent, name .. "Marks", size, UDim2.new())
	over.ZIndex = 3
	return { frame = group, turn = turn, land = land, over = over, pins = {}, drawn = 0, px = 0 }
end
-- px are the pixels of a stud. New ones are added, another size begins anew.
local function paint(v: View, px: number)
	if math.abs(v.px - px) > 1e-4 then
		v.px, v.drawn = px, 0
		v.land:ClearAllChildren()
	end
	for i = v.drawn + 1, #rows do
		local r = rows[i]
		local plate = frame(v.land, "Plate", UDim2.fromOffset(math.max(1, r[3] * px), math.max(1, r[4] * px)), UDim2.fromOffset(r[1] * px, r[2] * px))
		plate.AnchorPoint = Vector2.new(0.5, 0.5)
		plate.Rotation = -math.deg(r[5])
		plate.BackgroundTransparency = 0
		plate.BackgroundColor3 = Color3.fromHex(r[7])
		plate.ZIndex = i
		if r[8] then
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0.5, 0)
			corner.Parent = plate
		end
	end
	v.drawn = #rows
	S.Drawn = #rows
end
local function pin(v: View, key: string, text: string, color: Color3, names: boolean): any
	local one = v.pins[key]
	if not one then
		local dot = frame(v.over, "Pin", UDim2.fromOffset(12, 12), UDim2.new())
		dot.AnchorPoint = Vector2.new(0.5, 0.5)
		dot.BackgroundTransparency = 0
		local corner = Instance.new("UICorner")
		corner.CornerRadius = UDim.new(0.5, 0)
		corner.Parent = dot
		local edge = Instance.new("UIStroke")
		edge.Thickness = 2
		edge.Color = S.style.colors.edge
		edge.Parent = dot
		one = { dot = dot, seen = 0 }
		if names and text ~= "" then
			local label = Instance.new("TextLabel")
			label.Name = "Name"
			label.BackgroundTransparency = 1
			label.AnchorPoint = Vector2.new(0.5, 1)
			label.Position = UDim2.new(0.5, 0, 0, -3)
			label.Size = UDim2.fromOffset(120, 16)
			label.TextSize = 13
			label.Parent = dot
			S.style:Loose(label, "body")
			one.label = label
		end
		v.pins[key] = one
	end
	one.dot.BackgroundColor3 = color
	if one.label then
		one.label.Text = text
	end
	one.seen = S.turn
	return one
end
local function put(v: View, names: boolean, at: Vector3, center: Vector3, yaw: number, range: number, round: boolean, key: string, text: string, color: Color3, edge: boolean, size: number)
	local x, y = S.rules.place(at.X - center.X, at.Z - center.Z, yaw, range)
	local hx, hy, out = S.rules.hold(x, y, round, 0.92)
	if out and not edge then
		return
	end
	local one = pin(v, key, text, color, names)
	local wide = if out then size * 0.75 else size
	one.dot.Size = UDim2.fromOffset(wide, wide)
	one.dot.Position = UDim2.fromScale(0.5 + hx / 2, 0.5 + hy / 2)
end
local function goal(): Vector3?
	local root = S.root
	local at = player:GetAttribute("GoalAt") or (root and root:GetAttribute("GoalAt"))
	return if S.cfg.goal and typeof(at) == "Vector3" then at else nil
end
local function fill(v: View, names: boolean, center: Vector3, yaw: number, range: number, round: boolean, me: BasePart, look: number)
	S.turn = (S.turn or 0) + 1
	for _, m in marks do
		put(v, names, Vector3.new(m.x, 0, m.z), center, yaw, range, round, "m" .. m.key, m.text, Color3.fromHex(m.color), m.edge, if names then 14 else 11)
	end
	local to = goal()
	if to then
		put(v, names, to, center, yaw, range, round, "goal", "", S.style.colors.accent, true, 14)
	end
	if S.cfg.others ~= "none" then
		for _, p in Players:GetPlayers() do
			local root = p ~= player and p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if root and root:IsA("BasePart") and (S.cfg.others == "all" or (p.Team ~= nil and p.Team == player.Team)) then
				put(v, false, root.Position, center, yaw, range, round, "p" .. p.UserId, "", if p.Team then p.TeamColor.Color else Color3.new(1, 1, 1), S.cfg.others == "team", 8)
			end
		end
	end
	local own = pin(v, "me", "", S.style.colors.accent, false)
	if not own.nose then
		-- Where one looks.
		own.nose = frame(own.dot, "Nose", UDim2.fromOffset(4, 9), UDim2.new(0.5, 0, 0, 1))
		own.nose.AnchorPoint = Vector2.new(0.5, 1)
		own.nose.BackgroundTransparency = 0
		own.nose.BackgroundColor3 = Color3.new(1, 1, 1)
		own.dot.ZIndex = 5
	end
	local x, y = S.rules.place(me.Position.X - center.X, me.Position.Z - center.Z, yaw, range)
	own.dot.Size = UDim2.fromOffset(12, 12)
	own.dot.Position = UDim2.fromScale(0.5 + x / 2, 0.5 + y / 2)
	own.dot.Rotation = math.deg(yaw - look)
	for key, one in v.pins do
		if one.seen ~= S.turn then
			one.dot:Destroy()
			v.pins[key] = nil
		end
	end
end
local function layout()
	local camera = workspace.CurrentCamera
	local v = small
	if not v then
		return
	end
	local screen = if camera then camera.ViewportSize else Vector2.new(1280, 720)
	local phone = screen.Y < 500
	local size: number = if phone then math.min(92, S.cfg.size) else S.cfg.size
	-- Below the values of ui/hud, above the stick of a phone.
	local y = if phone then 92 else 150
	local left = S.cfg.side == "left"
	local holder = v.frame.Parent :: Frame
	holder.Size = UDim2.fromOffset(size, size)
	holder.AnchorPoint = Vector2.new(if left then 0 else 1, 0)
	holder.Position = UDim2.new(if left then 0 else 1, if left then 12 else -12, 0, y)
	S.pixels = size
end
local function build()
	gui = Instance.new("ScreenGui")
	gui.Name = "MapView"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	if S.cfg.small then
		local holder = Instance.new("TextButton")
		holder.Name = "SmallMap"
		holder.Text = ""
		holder.AutoButtonColor = false
		holder.BackgroundTransparency = 1
		holder.Parent = gui
		local v = view(holder, "Small", UDim2.fromScale(1, 1))
		local corner = Instance.new("UICorner")
		corner.CornerRadius = if S.cfg.round then UDim.new(0.5, 0) else UDim.new(0, 10)
		corner.Parent = v.frame
		local rim = Instance.new("UIStroke")
		rim.Thickness = 3
		rim.Color = S.style.colors.edge
		rim.Parent = v.frame
		small = v
		holder.Activated:Connect(function()
			if S.window then
				S.window:Open()
			end
		end)
		layout()
		local camera = workspace.CurrentCamera
		if camera then
			camera:GetPropertyChangedSignal("ViewportSize"):Connect(layout)
		end
	end
	if S.cfg.compass then
		local bar = frame(gui, "Compass", UDim2.new(0.34, 0, 0, 26), UDim2.new(0.5, 0, 0, 8))
		bar.AnchorPoint = Vector2.new(0.5, 0)
		bar.ClipsDescendants = true
		S.style:Panel(bar, "card")
		for i, word in { "N", "NE", "E", "SE", "S", "SW", "W", "NW" } do
			local label = Instance.new("TextLabel")
			label.Name = word
			label.BackgroundTransparency = 1
			label.AnchorPoint = Vector2.new(0.5, 0)
			label.Size = UDim2.fromOffset(30, 26)
			label.Text = word
			label.TextSize = if #word == 1 then 16 else 12
			label.ZIndex = 2
			label.Parent = bar
			S.style:Text(label, "body")
			local a = (i - 1) * math.pi / 4
			letters[i] = { label = label, x = math.sin(a), z = -math.cos(a) }
		end
		strip = bar
	end
end
local function compass(look: number, me: BasePart)
	local bar = strip
	if not bar then
		return
	end
	-- The card of the goal stands at the top.
	local root = S.root
	local busy = player:GetAttribute("Objective") or (root and root:GetAttribute("Objective"))
	bar.Position = UDim2.new(0.5, 0, 0, if busy and busy ~= "" then 86 else 8)
	for _, one in letters do
		local at = S.rules.strip(look, one.x, one.z, 150)
		one.label.Visible = at ~= nil and math.abs(at) < 0.92
		one.label.Position = UDim2.fromScale(0.5 + (at or 0) / 2, 0)
	end
	S.ticks = S.ticks or {}
	local n = 0
	local function tick(x: number, z: number, color: Color3)
		local at = S.rules.strip(look, x - me.Position.X, z - me.Position.Z, 150)
		if at and math.abs(at) < 0.95 then
			n += 1
			local dot = S.ticks[n]
			if not dot then
				dot = frame(bar, "Tick", UDim2.fromOffset(6, 6), UDim2.new())
				dot.AnchorPoint = Vector2.new(0.5, 1)
				dot.BackgroundTransparency = 0
				S.ticks[n] = dot
			end
			dot.Visible = true
			dot.BackgroundColor3 = color
			dot.Position = UDim2.new(0.5 + at / 2, 0, 1, -1)
		end
	end
	for _, m in marks do
		tick(m.x, m.z, Color3.fromHex(m.color))
	end
	local to = goal()
	if to then
		tick(to.X, to.Z, S.style.colors.accent)
	end
	for i = n + 1, #S.ticks do
		S.ticks[i].Visible = false
	end
end
local function open(body: any, _window: any)
	local holder = frame(body, "BigMap", UDim2.fromScale(1, 1), UDim2.new())
	local square = Instance.new("UIAspectRatioConstraint")
	square.Parent = holder
	local v = view(holder, "Big", UDim2.fromScale(1, 1))
	big = v
	for _, m in marks do
		if m.travel then
			-- A mark one can travel to is a button.
			local button = Instance.new("TextButton")
			button.Name = "Go_" .. m.key
			button.Text = S.style:Words(S.cfg.go)
			button.TextSize = 13
			button.Size = UDim2.fromOffset(70, 26)
			button.AnchorPoint = Vector2.new(0.5, 0)
			button.ZIndex = 6
			button:SetAttribute("X", m.x)
			button:SetAttribute("Z", m.z)
			button.Parent = v.over
			S.style:Button(button, true)
			button.Activated:Connect(function()
				S.net:Ask("map", { key = m.key }, function(ok)
					if ok and S.window then
						S.window:Close()
					else
						S.style:Act("deny", button)
					end
				end)
			end)
		end
	end
end
local function step()
	local root = S.kit:Body()
	local camera = workspace.CurrentCamera
	if not root or not camera then
		return
	end
	gui.Enabled = player:GetAttribute("NoMap") ~= true
	local way = camera.CFrame.LookVector
	local look = math.atan2(-way.X, -way.Z)
	local v = small
	if v and gui.Enabled then
		local px = S.pixels / 2 / S.cfg.range
		paint(v, px)
		local yaw = if S.cfg.turns then look else 0
		v.turn.Rotation = math.deg(yaw)
		v.land.Position = UDim2.new(0.5, -root.Position.X * px, 0.5, -root.Position.Z * px)
		fill(v, false, root.Position, yaw, S.cfg.range, S.cfg.round, root, look)
	end
	compass(look, root)
	local b = big
	if b then
		if not b.frame.Parent or not b.frame:IsDescendantOf(player) then
			big = nil
			return
		end
		local wide = b.frame.AbsoluteSize.X
		if wide > 0 then
			local x, z, half = S.rules.bounds(rows)
			local px = wide / 2 / half
			paint(b, px)
			b.land.Position = UDim2.new(0.5, -x * px, 0.5, -z * px)
			fill(b, true, Vector3.new(x, 0, z), 0, half, false, root, look)
			for _, button in b.over:GetChildren() do
				if button:IsA("TextButton") then
					button.Position = UDim2.fromScale(math.clamp(0.5 + (button:GetAttribute("X") - x) / half / 2, 0.14, 0.86), math.clamp(0.52 + (button:GetAttribute("Z") - z) / half / 2, 0, 0.9))
				end
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/map"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.Drawn = 0
	S.root = game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "mapland" then
			if d.from == 1 then
				rows = {}
			end
			table.move(d.rows, 1, #d.rows, #rows + 1, rows)
		elseif topic == "mapmarks" then
			marks = d.list
			S.Marks = marks
			if S.window and big then
				S.window:Refresh()
			end
		end
	end)
end
function S:Start()
	build()
	if S.cfg.big then
		S.window = S.dock:Window({ id = "Map", label = S.cfg.label, icon = "map", title = S.cfg.label, order = S.cfg.order, still = true, fill = open })
	end
	S.net:Request("map", { key = "" })
	local beat = 0
	RunService.RenderStepped:Connect(function(dt)
		beat += dt
		-- The picture of a turned map is made anew each time, thirty times a second are enough.
		if beat >= 1 / 30 then
			beat = 0
			step()
		end
	end)
end
return S
