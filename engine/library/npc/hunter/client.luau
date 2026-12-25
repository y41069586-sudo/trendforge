--!strict
-- What being hunted feels like: a body that roams, stops, roars and runs, a red
-- edge on the side it comes from, a heart that beats faster, things that shine
-- in the corridors and lie on the back of whoever carries them.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ContextActionService = game:GetService("ContextActionService")
local player = Players.LocalPlayer
local S = {} :: any
type View = { node: Instance, kind: any, body: any, mark: BillboardGui, near: boolean }
type Thing = { node: Instance, model: Model, at: Vector3, low: number, shown: boolean, since: number }
local views: { [Instance]: View } = {}
local things: { [Instance]: Thing } = {}
local packs: { [Player]: { Model } } = {}
local effects: Folder
local ui: any = {}
local closest, chased = math.huge, false
local danger = Vector3.zero

local function position(): Vector3?
	local root = player.Character and player.Character.PrimaryPart
	return root and root.Position
end
local function each(model: Model, fn: (BasePart) -> ())
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			fn(part)
		end
	end
end
-- How deep the lowest part of a model lies under its middle.
local function low(model: Model): number
	local root = model.PrimaryPart :: BasePart
	local least = 0
	each(model, function(part)
		if part ~= root then
			least = math.min(least, part.Position.Y - part.Size.Y / 2 - root.Position.Y)
		end
	end)
	return -least
end

-- Hunters ------------------------------------------------------------------
local function make(node: Instance): View?
	local plan = S.cfg.mazes[node:GetAttribute("Maze") or 0]
	local at = node:GetAttribute("At") :: Vector3?
	if not plan or not at then
		return nil
	end
	local kind = plan.hunter
	local body = S.body:Make(kind, at, true)
	local mark = Instance.new("BillboardGui")
	mark.Name = "Seen"
	mark.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	mark.Size = UDim2.fromScale(4, 4)
	mark.StudsOffsetWorldSpace = Vector3.new(0, body.tall + 2.4, 0)
	mark.AlwaysOnTop = true
	mark.LightInfluence = 0
	mark.MaxDistance = 90
	mark.Enabled = false
	mark.Adornee = body.model.PrimaryPart
	local label = Instance.new("TextLabel")
	label.Name = "Mark"
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.TextScaled = true
	label.Text = "!"
	S.style:Loose(label, "title")
	label.TextColor3 = Color3.fromRGB(255, 82, 64)
	label.Parent = mark
	mark.Parent = body.model
	return { node = node, kind = kind, body = body, mark = mark, near = false }
end
local function hunt(v: View, now: number, step: number)
	local body = v.body
	local state = (v.node:GetAttribute("State") :: string?) or "rest"
	local at = (v.node:GetAttribute("At") :: Vector3?) or body.at
	if (at - body.at).Magnitude > 40 then
		body.at = at
	end
	-- The body knows walking, drawing back, striking and standing.
	local pose = if state == "roam" or state == "hunt" then "walk" elseif state == "search" then "rest" else state
	if pose ~= body.state then
		body.state, body.since = pose, now
	end
	local before = math.floor(body.phase / math.pi)
	local moved = S.body:Move(body, at, step, 10)
	local prey = v.node:GetAttribute("Prey")
	local who = if type(prey) == "number" then Players:GetPlayerByUserId(prey) else nil
	local root = who and who.Character and who.Character.PrimaryPart
	S.body:Turn(body, if state == "warn" and root then root.Position - body.at elseif state == "search" then Vector3.new(math.sin(now * 2.4 + body.phase), 0, math.cos(now * 2.4 + body.phase)) else moved, step)
	S.body:Draw(body, now)
	S.body:Veil(body, v.kind.size)
	v.mark.Enabled = state == "warn"
	local me = position()
	local far = if me then (me - body.at).Magnitude else math.huge
	-- Heavy steps tell from afar that it comes.
	if pose == "walk" and far < 60 and math.floor(body.phase / math.pi) ~= before then
		S.feel:Note(-22, 0.5 * (1 - far / 60))
	end
	if far < closest then
		closest, danger = far, body.at
	end
	if prey == player.UserId and (state == "hunt" or state == "warn") then
		closest, danger, chased = far, body.at, true
	end
end

-- Things to bring out ----------------------------------------------------------
local function place(t: Thing, now: number)
	local bob = t.at + Vector3.new(0, 1.1 + math.sin(now * 2.2 + t.at.X) * 0.25 + t.low, 0)
	t.model:PivotTo(CFrame.new(bob) * CFrame.Angles(0, now * 1.4 + t.at.Z, 0))
end
local function lies(node: Instance): Thing?
	local at = node:GetAttribute("At") :: Vector3?
	if not at then
		return nil
	end
	local model = S.models:Make(S.cfg.goods.model, { plain = true, scale = S.cfg.goods.scale })
	local deep = low(model)
	local ring = Instance.new("Part")
	ring.Name = "Ring"
	ring.Shape = Enum.PartType.Cylinder
	ring.Size = Vector3.new(0.12, 4.4, 4.4)
	ring.Color = S.style.colors.accent
	ring.Material = Enum.Material.Neon
	ring.Transparency = 0.45
	ring.Anchored, ring.CanCollide, ring.CanQuery, ring.CanTouch = true, false, false, false
	ring.CFrame = CFrame.new(at + Vector3.new(0, 0.1, 0)) * CFrame.Angles(0, 0, math.rad(90))
	ring.Parent = model
	model.Name = "Find"
	model.Parent = effects
	local thing: Thing = { node = node, model = model, at = at, low = deep, shown = true, since = os.clock() }
	place(thing, os.clock())
	return thing
end
-- What somebody carries sits on the back, one on top of the other.
local function pack(p: Player, now: number)
	local n = (p:GetAttribute("Carried") :: number?) or 0
	local root = p.Character and p.Character.PrimaryPart
	local list = packs[p] or {}
	packs[p] = list
	while #list > n or (#list > 0 and not root) do
		(table.remove(list) :: Model):Destroy()
	end
	if not root then
		return
	end
	while #list < math.min(n, 8) do
		local model = S.models:Make(S.cfg.goods.model, { plain = true, scale = (S.cfg.goods.scale or 1) * 0.55 })
		model.Name = "Carried"
		model.Parent = effects
		table.insert(list, model)
	end
	for i, model in list do
		-- A tower that sways, so everybody sees who dares how much.
		local sway = math.sin(now * 5 + i * 0.4) * 0.05 * i
		model:PivotTo(root.CFrame * CFrame.new(sway, -0.7 + (i - 1) * 1.15, 1.35) * CFrame.Angles(0, i * 0.7, 0))
	end
end

-- Screen ---------------------------------------------------------------------
local function sprint()
	S.net:Ask("sprint", {}, function(ok)
		if ok then
			S.feel:Cue("swing")
			S.feel:Widen(9)
			S.style:Pop(ui.sprint, 1.08)
		else
			S.style:Shake(ui.sprint)
		end
	end)
end
local function controls()
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Hunt"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui:SetAttribute("Under", true)
	local row = Instance.new("Frame")
	row.Name = "Row"
	row.AnchorPoint = Vector2.new(0.5, 1)
	row.Position = UDim2.new(0.5, 0, 1, -12)
	row.Size = UDim2.fromOffset(300, 58)
	row.BackgroundTransparency = 1
	row.Parent = gui
	local button = Instance.new("TextButton")
	button.Name = "Sprint"
	button.Size = UDim2.fromOffset(164, 58)
	button.Text = S.style:Words("Sprint")
	button.TextSize = 22
	S.style:Button(button, true)
	button:SetAttribute("Act", "none")
	button.Parent = row
	button.Activated:Connect(sprint)
	local bag = Instance.new("Frame")
	bag.Name = "Bag"
	bag.Position = UDim2.fromOffset(174, 4)
	bag.Size = UDim2.fromOffset(120, 50)
	S.style:Panel(bag)
	bag.Parent = row
	local count = Instance.new("TextLabel")
	count.Name = "Count"
	count.Position = UDim2.fromOffset(44, 0)
	count.Size = UDim2.new(1, -52, 1, 0)
	count.BackgroundTransparency = 1
	count.TextXAlignment = Enum.TextXAlignment.Left
	count.Text = ""
	S.style:Text(count, "title")
	count.TextSize = 22
	count.Parent = bag
	S.models:Picture(bag, S.cfg.goods.model, UDim2.fromOffset(38, 38), UDim2.fromOffset(4, 6))
	gui.Parent = player:WaitForChild("PlayerGui")
	-- Four red edges, the one the hunter comes from is the strongest.
	local edge = Instance.new("ScreenGui")
	edge.Name = "Danger"
	edge.ResetOnSpawn = false
	edge.IgnoreGuiInset = true
	edge.DisplayOrder = 0
	local edges = {}
	local places: { [string]: { any } } = {
		Left = { UDim2.fromScale(0.2, 1), UDim2.fromScale(0, 0), 0 },
		Right = { UDim2.fromScale(0.2, 1), UDim2.fromScale(0.8, 0), 180 },
		Top = { UDim2.fromScale(1, 0.2), UDim2.fromScale(0, 0), 90 },
		Bottom = { UDim2.fromScale(1, 0.24), UDim2.fromScale(0, 0.76), 270 },
	}
	for name, e in places do
		local frame = Instance.new("Frame")
		frame.Name = name
		frame.Size, frame.Position = e[1], e[2]
		frame.BackgroundColor3 = Color3.fromRGB(214, 26, 26)
		frame.BorderSizePixel = 0
		frame.BackgroundTransparency = 1
		local gradient = Instance.new("UIGradient")
		gradient.Rotation = e[3]
		gradient.Transparency = NumberSequence.new(0, 1)
		gradient.Parent = frame
		frame.Parent = edge
		edges[name] = frame
	end
	edge.Parent = player:WaitForChild("PlayerGui")
	ui = { gui = gui, row = row, sprint = button, count = count, edges = edges }
	ContextActionService:BindAction("Sprint", function(_, state)
		if state == Enum.UserInputState.Begin then
			sprint()
		end
		return Enum.ContextActionResult.Pass
	end, false, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL3)
end
local function inMaze(): boolean
	for _, v in views do
		if v.near then
			return true
		end
	end
	return false
end
local function screen()
	if not ui.gui then
		return
	end
	local close = not S.cfg.share or inMaze()
	ui.row.Visible = close
	local left = ((player:GetAttribute("SprintAt") :: number?) or 0) - workspace:GetServerTimeNow()
	local fast = player:GetAttribute("Sprint") == true
	ui.sprint.Text = if fast then S.style:Words("Run!") elseif left > 0 then tostring(math.ceil(left)) else S.style:Words("Sprint")
	local n, most = (player:GetAttribute("Carried") :: number?) or 0, (player:GetAttribute("Limit") :: number?) or S.cfg.carry
	ui.count.Text = `{n}/{most}`
end
local level, nextBeat = 0, 0
local function pulse(now: number, step: number)
	local dread = if closest < math.huge then S.rules.dread(closest, chased) else 0
	level += (dread - level) * math.min(1, step * 5)
	if dread > 0.12 and now >= nextBeat then
		nextBeat = now + 1.15 - 0.7 * dread
		S.feel:Note(-26, 0.35 + 0.55 * dread)
		task.delay(0.16, function()
			S.feel:Note(-29, 0.25 + 0.45 * dread)
		end)
	end
	local camera, me = workspace.CurrentCamera, position()
	if not ui.edges or not camera or not me then
		return
	end
	local way = (danger - me) * Vector3.new(1, 0, 1)
	way = if way.Magnitude > 0.1 then way.Unit else Vector3.zero
	local side, ahead = way:Dot(camera.CFrame.RightVector), way:Dot(camera.CFrame.LookVector)
	local beat = 0.85 + 0.15 * math.sin(now * (4 + 8 * dread))
	local from: { [string]: number } = { Left = -side, Right = side, Top = ahead * 0.7, Bottom = -ahead }
	for name, amount in from do
		local strong = if chased or level > 0.35 then level * beat * (0.18 + 0.62 * math.max(0, amount)) else 0
		ui.edges[name].BackgroundTransparency = 1 - math.clamp(strong, 0, 0.8)
	end
end
local function gear(body: ScrollingFrame, window: any)
	S.dock:List(body)
	for i, item in S.cfg.gear do
		local at = (player:GetAttribute("Gear_" .. item.key) :: number?) or 0
		local price = item.prices[at + 1]
		local row = S.dock:Row(body, {
			order = i,
			title = item.name,
			about = if price then `{item.about}. Level {at} of {#item.prices}` else `{item.about}. As good as it gets`,
			icon = item.icon,
			side = 118,
		})
		if price then
			local button: TextButton
			button = S.dock:Act(row, S.short(price), ((player:GetAttribute("Coins") :: number?) or 0) >= price, function()
				S.net:Ask("gear", { key = item.key }, function(ok)
					S.style:Act(if ok then "buy" else "deny", button)
					if ok then
						task.delay(0.3, function()
							window:Refresh()
						end)
					else
						S.style:Shake(button)
						button.Text = `{S.short(math.max(1, price - ((player:GetAttribute("Coins") :: number?) or 0)))} more`
					end
				end)
			end)
		end
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/hunter"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.body = ctx.systems["npc/body"]
	S.locks = ctx.systems["world/locks"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.feel = ctx.systems["fx/feel"]
	S.short = ctx.shared["ui/hud"].short
	effects = Instance.new("Folder")
	effects.Name = "HuntViews"
	effects.Parent = workspace
	S.Views = views
end
function S:Start()
	local folder, ground = workspace:WaitForChild("Hunters"), workspace:WaitForChild("Loot")
	controls()
	for _, maze in S.cfg.mazes do
		S.locks:Watch(maze.area)
	end
	local window = S.dock:Window({ id = "Gear", label = "Gear", title = "Better gear", icon = "bag", order = 1, wallet = true, fill = gear })
	local function offer()
		local can = false
		for _, item in S.cfg.gear do
			local price = item.prices[((player:GetAttribute("Gear_" .. item.key) :: number?) or 0) + 1]
			can = can or (price ~= nil and ((player:GetAttribute("Coins") :: number?) or 0) >= price)
		end
		window:Badge(if can then "!" else nil)
	end
	player:GetAttributeChangedSignal("Coins"):Connect(offer)
	Players.PlayerRemoving:Connect(function(p)
		for _, model in packs[p] or {} do
			model:Destroy()
		end
		packs[p] = nil
	end)
	local passed, slow = 0, 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		slow += dt
		if passed < 1 / 40 then
			return
		end
		local step, now = passed, os.clock()
		passed = 0
		closest, chased = math.huge, false
		for _, v in views do
			hunt(v, now, step)
		end
		local me = position()
		for _, t in things do
			if t.shown and me and (t.at - me).Magnitude < 90 then
				place(t, now)
			end
		end
		for _, p in Players:GetPlayers() do
			pack(p, now)
		end
		pulse(now, step)
		if slow >= 0.2 then
			slow = 0
			screen()
		end
	end)
	-- Bodies and things exist only around the player.
	while true do
		local me = position() or (workspace.CurrentCamera and workspace.CurrentCamera.CFrame.Position)
		for _, node in if me then folder:GetChildren() else {} do
			local at = node:GetAttribute("At") :: Vector3?
			local far = if at then (at - (me :: Vector3)).Magnitude else math.huge
			local v = views[node]
			if not v and far < 170 then
				views[node] = make(node) :: any
			elseif v and far > 200 then
				v.body.model:Destroy()
				views[node] = nil
			elseif v then
				v.near = far < 110
			end
		end
		for _, node in if me then ground:GetChildren() else {} do
			local at = node:GetAttribute("At") :: Vector3?
			local shown = node:GetAttribute("Shown") == true and at ~= nil and (at - (me :: Vector3)).Magnitude < 150
			local t = things[node]
			if t and (not shown or t.at ~= at) then
				t.model:Destroy()
				things[node] = nil
				t = nil :: any
			end
			if shown and not t then
				things[node] = lies(node) :: any
			end
		end
		task.wait(0.2)
	end
end
return S
