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
type View = { node: Instance, kind: any, body: any, bar: any, from: Vector3 }
local views: { [Instance]: View } = {}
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
	local body = S.body:Make(kind, at, kind.boss == true)
	body.phase = (node:GetAttribute("Kind") :: number) * 1.3 + at.X
	body.state = (node:GetAttribute("State") :: string?) or "rest"
	return { node = node, kind = kind, body = body, bar = head(body.model, kind, body.tall), from = at }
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
				S.feel:Cue("slam", v.body.at)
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
			v.body.flash = os.clock() + 0.09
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
		local far = (v.body.at - me).Magnitude
		close = close or far < 90
		if v.kind.boss and v.body.state ~= "down" and far < 75 then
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
			S.models:Picture(old.Parent, class.model .. i, old.Size, old.Position, true);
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
			S.models:Picture(old.Parent, class.model .. math.max(3, math.min(#S.cfg.weapons, (player:GetAttribute("Arm") :: number?) or 1)), old.Size, old.Position, true);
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

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/foes"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.body = ctx.systems["npc/body"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.locks = ctx.systems["world/locks"]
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
	for _, kind in S.cfg.kinds do
		S.locks:Watch(kind.area)
	end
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
			local body = v.body
			local state = (v.node:GetAttribute("State") :: string?) or "rest"
			local at = (v.node:GetAttribute("At") :: Vector3?) or body.at
			if state ~= body.state then
				if state == "down" then
					S.body:Shatter(body)
				elseif body.state == "down" then
					body.at = at
				end
				v.from = body.at
				body.state, body.since = state, now
			end
			local alive = state ~= "down"
			S.body:Hide(body, not alive)
			v.bar.gui.Enabled = alive
			if not alive then
				continue
			end
			local moved = S.body:Move(body, at, step, if state == "recover" then 16 else 11)
			-- Leaping bodies fly in a bow.
			local way = Vector3.new(at.X - v.from.X, 0, at.Z - v.from.Z).Magnitude
			if state == "recover" and v.kind.attack == "leap" and way > 2 then
				local done = 1 - math.clamp(Vector3.new(at.X - body.at.X, 0, at.Z - body.at.Z).Magnitude / way, 0, 1)
				body.at = Vector3.new(body.at.X, at.Y + math.sin(done * math.pi) * 4, body.at.Z)
			end
			local aim = v.node:GetAttribute("Aim") :: Vector3?
			S.body:Turn(body, if state == "rest" then moved else (aim or at) - body.at, step)
			S.body:Draw(body, now)
			if v.kind.boss then
				S.body:Veil(body, v.kind.size)
			end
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
				v.body.model:Destroy()
				views[node] = nil
			end
		end
		task.wait(0.4)
	end
end
return S
