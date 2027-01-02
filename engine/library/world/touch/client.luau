--!strict
-- The button on a thing, the thing that brightens and moves, the hand that takes it.
local Players = game:GetService("Players")
local Prompts = game:GetService("ProximityPromptService")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
type Shown = { gui: BillboardGui, spot: Attachment, fill: Frame, light: { () -> () }, links: { RBXScriptConnection }, tween: Tween? }
local shown: { [ProximityPrompt]: Shown } = {}
local moving: { [Instance]: boolean } = {}

local function thingOf(prompt: ProximityPrompt): Instance?
	local link = prompt:FindFirstChild("Thing")
	return if link and link:IsA("ObjectValue") then link.Value else nil
end
-- All parts of the thing a prompt belongs to, with the surface drawn over them.
local function partsOf(prompt: ProximityPrompt): { BasePart }
	local thing, piece = thingOf(prompt), prompt:GetAttribute("Piece")
	local out: { BasePart } = {}
	if not thing then
		return out
	end
	local list: { Instance } = if type(piece) == "string" and thing.Parent
		then thing.Parent:GetChildren()
		elseif thing:IsA("Model") then thing:GetDescendants()
		else { thing }
	for _, one in list do
		if one:IsA("BasePart") and one.Transparency < 0.9 and (type(piece) ~= "string" or one.Name:sub(1, #piece) == piece) then
			table.insert(out, one)
		end
	end
	return out
end
local function place(prompt: ProximityPrompt): Vector3
	local part = prompt.Parent :: BasePart
	local at = prompt:GetAttribute("At")
	return if typeof(at) == "Vector3" then part.CFrame * at else part.Position
end

-- Where a hand touches it, seen from the eyes, and which way that side looks.
local function surface(prompt: ProximityPrompt): (Vector3, Vector3?, number?)
	local at = place(prompt)
	local eye = (workspace.CurrentCamera :: Camera).CFrame.Position
	local best, normal, least = at, nil :: Vector3?, 2.5
	local low, high = nil :: Vector3?, nil :: Vector3?
	for _, part in partsOf(prompt) do
		local half = part.Size / 2
		low = if low then low:Min(part.Position - half) else part.Position - half
		high = if high then high:Max(part.Position + half) else part.Position + half
		-- A little towards the eyes, so that it is the near side of a thing.
		local from = part.CFrame:PointToObjectSpace(at + (eye - at).Unit * 0.6)
		local p = S.rules.nearest({ half.X, half.Y, half.Z }, { from.X, from.Y, from.Z })
		local on = part.CFrame * Vector3.new(p[1], p[2], p[3])
		local d = (on - at).Magnitude
		if d < least then
			best, least = on, d
			local n = S.rules.face({ half.X, half.Y, half.Z }, { from.X, from.Y, from.Z })
			normal = part.CFrame:VectorToWorldSpace(Vector3.new(n[1], n[2], n[3]))
		end
	end
	return best, normal, if low and high then (high - low).Magnitude else nil
end

-- Looked at --------------------------------------------------------------------
local function brighten(prompt: ProximityPrompt): { () -> () }
	local undo = {}
	local glow: number = S.cfg.glow
	local thing = thingOf(prompt)
	if glow <= 0 or not thing then
		return undo
	end
	if thing:IsA("Model") then
		local edge = Instance.new("Highlight")
		edge.Name = "Looked"
		edge.FillColor, edge.OutlineColor = Color3.new(1, 1, 1), Color3.new(1, 1, 1)
		edge.FillTransparency = 1 - 0.16 * glow
		edge.OutlineTransparency = 1 - 0.7 * glow
		edge.DepthMode = Enum.HighlightDepthMode.Occluded
		edge.Adornee = thing
		edge.Parent = thing
		table.insert(undo, function()
			edge:Destroy()
		end)
		return undo
	end
	-- Furniture is part of the map, so it only gets a little lighter.
	for _, part in partsOf(prompt) do
		local before = part.Color
		part.Color = before:Lerp(Color3.new(1, 1, 1), 0.22 * glow)
		local mine = part.Color
		table.insert(undo, function()
			if part.Color == mine then
				part.Color = before
			end
		end)
	end
	return undo
end
local function keyOf(prompt: ProximityPrompt, input: Enum.ProximityPromptInputType): string
	if input == Enum.ProximityPromptInputType.Gamepad then
		return (prompt.GamepadKeyCode.Name:gsub("^Button", ""))
	end
	return prompt.KeyboardKeyCode.Name
end
-- Small: a key that fills up, one verb and only where needed a price below.
local function draw(prompt: ProximityPrompt, input: Enum.ProximityPromptInputType): Shown
	local style = S.style
	local touch = input == Enum.ProximityPromptInputType.Touch
	local spot = Instance.new("Attachment")
	spot.Name = "Touch"
	local at = prompt:GetAttribute("At")
	spot.Position = if typeof(at) == "Vector3" then at else Vector3.zero
	spot.Parent = prompt.Parent
	local side = if touch then 46 else 30
	local gui = Instance.new("BillboardGui")
	gui.Name = "Touch"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Adornee = spot
	gui.AlwaysOnTop = true
	gui.LightInfluence = 0
	gui.ResetOnSpawn = false
	gui.Active = true
	gui.Size = UDim2.fromOffset(220, side + 22)
	-- Whatever is pressed has to be reached with a thumb.
	local button = Instance.new("TextButton")
	button.Name = "Hold"
	button.AnchorPoint = Vector2.new(0.5, 0)
	button.Position = UDim2.fromScale(0.5, 0)
	button.Size = UDim2.fromScale(1, 1)
	button.BackgroundTransparency = 1
	button.Text = ""
	button.AutoButtonColor = false
	button.Parent = gui
	local row = Instance.new("Frame")
	row.Name = "Row"
	row.BackgroundTransparency = 1
	row.Size = UDim2.new(1, 0, 0, side)
	row.Parent = button
	local line = Instance.new("UIListLayout")
	line.FillDirection = Enum.FillDirection.Horizontal
	line.HorizontalAlignment = Enum.HorizontalAlignment.Center
	line.VerticalAlignment = Enum.VerticalAlignment.Center
	line.SortOrder = Enum.SortOrder.LayoutOrder
	line.Padding = UDim.new(0, 8)
	line.Parent = row
	local cap = Instance.new("Frame")
	cap.Name = "Key"
	cap.LayoutOrder = 1
	cap.Size = UDim2.fromOffset(side, side)
	cap.ClipsDescendants = true
	cap.BackgroundColor3 = style.colors.panel
	cap.BackgroundTransparency = 0.18
	cap.BorderSizePixel = 0
	local round = Instance.new("UICorner")
	-- A finger is round, a key has corners like all plates of this game.
	round.CornerRadius = if touch then UDim.new(0.5, 0) else UDim.new(0, math.clamp(style.cfg.corner, 0, 10))
	round.Parent = cap
	local edge = Instance.new("UIStroke")
	edge.Color, edge.Thickness, edge.Transparency = style.colors.ink, 1.5, 0.35
	edge.Parent = cap
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.AnchorPoint = Vector2.new(0, 1)
	fill.Position = UDim2.fromScale(0, 1)
	fill.Size = UDim2.fromScale(1, 0)
	fill.BackgroundColor3 = style.colors.accent
	fill.BorderSizePixel = 0
	fill.Parent = cap
	if touch then
		-- A finger tip instead of a key nobody has.
		local tip = Instance.new("Frame")
		tip.Name = "Finger"
		tip.AnchorPoint = Vector2.new(0.5, 0.5)
		tip.Position = UDim2.fromScale(0.5, 0.5)
		tip.Size = UDim2.fromScale(0.42, 0.42)
		tip.BackgroundColor3 = style.colors.ink
		tip.BorderSizePixel = 0
		tip.ZIndex = 2
		local ball = Instance.new("UICorner")
		ball.CornerRadius = UDim.new(0.5, 0)
		ball.Parent = tip
		tip.Parent = cap
	else
		local key = Instance.new("TextLabel")
		key.Name = "Letter"
		key.Size = UDim2.fromScale(1, 1)
		key.BackgroundTransparency = 1
		style:Text(key, "title")
		key.TextSize = 16
		key.ZIndex = 2
		key.Text = keyOf(prompt, input)
		key.Parent = cap
	end
	cap.Parent = row
	local verb, more = S.rules.short(prompt.ActionText)
	local text = Instance.new("TextLabel")
	text.Name = "Verb"
	text.LayoutOrder = 2
	text.AutomaticSize = Enum.AutomaticSize.X
	text.Size = UDim2.fromScale(0, 1)
	text.BackgroundTransparency = 1
	style:Loose(text, "title")
	text.TextSize = 17
	text.Text = if style.cfg.caps then verb:upper() else verb
	text.Parent = row
	if more ~= "" then
		local under = Instance.new("TextLabel")
		under.Name = "More"
		under.Size = UDim2.new(1, 0, 0, 20)
		under.Position = UDim2.fromOffset(0, side + 2)
		under.BackgroundTransparency = 1
		style:Loose(under, "body")
		under.TextSize = 13
		under.TextTruncate = Enum.TextTruncate.AtEnd
		under.Text = more
		under.Parent = button
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	local entry: Shown = { gui = gui, spot = spot, fill = fill, light = brighten(prompt), links = {}, tween = nil }
	table.insert(entry.links, button.InputBegan:Connect(function(one: InputObject)
		if one.UserInputType == Enum.UserInputType.Touch or one.UserInputType == Enum.UserInputType.MouseButton1 then
			prompt:InputHoldBegin()
		end
	end))
	table.insert(entry.links, button.InputEnded:Connect(function(one: InputObject)
		if one.UserInputType == Enum.UserInputType.Touch or one.UserInputType == Enum.UserInputType.MouseButton1 then
			prompt:InputHoldEnd()
		end
	end))
	table.insert(entry.links, prompt:GetAttributeChangedSignal("At"):Connect(function()
		spot.Position = prompt:GetAttribute("At") :: Vector3
	end))
	table.insert(entry.links, prompt:GetPropertyChangedSignal("ActionText"):Connect(function()
		local now = S.rules.short(prompt.ActionText)
		text.Text = if style.cfg.caps then now:upper() else now
	end))
	return entry
end
local function hide(prompt: ProximityPrompt)
	local entry = shown[prompt]
	shown[prompt] = nil
	if entry then
		for _, link in entry.links do
			link:Disconnect()
		end
		for _, undo in entry.light do
			undo()
		end
		entry.gui:Destroy()
		entry.spot:Destroy()
	end
end
local function fill(prompt: ProximityPrompt, on: boolean)
	local entry = shown[prompt]
	if entry then
		if entry.tween then
			entry.tween:Cancel()
		end
		local seconds = if on then math.max(0.05, prompt.HoldDuration) else 0.15
		local tween = TweenService:Create(entry.fill, TweenInfo.new(seconds, Enum.EasingStyle.Linear), { Size = UDim2.fromScale(1, if on then 1 else 0) })
		entry.tween = tween
		tween:Play()
	end
end

-- Used -------------------------------------------------------------------------
-- What is taken flies into the hand instead of being gone from one moment to the next.
local function take(prompt: ProximityPrompt, who: Player)
	local thing = thingOf(prompt)
	if not thing or not thing:IsA("Model") then
		return
	end
	local copy = thing:Clone()
	local extra = copy:FindFirstChild("Looked")
	if extra then
		extra:Destroy()
	end
	for _, part in copy:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
			part.LocalTransparencyModifier = if part:GetAttribute("Covered") then 1 else 0
		end
	end
	copy.Parent = workspace.CurrentCamera
	for _, part in partsOf(prompt) do
		part.LocalTransparencyModifier = 1
	end
	local from, begin = thing:GetPivot(), os.clock()
	local character = who.Character
	local hand = character and (character:FindFirstChild("RightHand") or character:FindFirstChild("Right Arm") or character.PrimaryPart)
	while os.clock() - begin < 0.32 do
		local t = (os.clock() - begin) / 0.32
		local goal = if hand and hand:IsA("BasePart") then hand.Position else from.Position
		copy:PivotTo(CFrame.new(from.Position:Lerp(goal, t * t) + Vector3.new(0, math.sin(t * math.pi) * 0.6, 0)) * from.Rotation)
		copy:ScaleTo(math.max(0.05, 1 - 0.65 * t))
		RunService.RenderStepped:Wait()
	end
	copy:Destroy()
	-- Refused after all, such as a full bag: it lies there as before.
	task.wait(0.5)
	for _, part in partsOf(prompt) do
		-- What lies under a mesh stays under it.
		part.LocalTransparencyModifier = if part:GetAttribute("Covered") then 1 else 0
	end
end
-- A lever goes down, a book moves towards the reader, a button gives way.
local function nudge(prompt: ProximityPrompt, way: string)
	local thing = thingOf(prompt)
	if not thing or moving[thing] then
		return
	end
	local at = place(prompt)
	local parts, frames = partsOf(prompt), {}
	if way == "turn" then
		-- Only the small part next to the button, if there is one.
		local best: BasePart?, least = nil, 1.1
		for _, part in parts do
			local d = (part.Position - at).Magnitude
			if part.Size.Magnitude < 2.4 and d < least then
				best, least = part, d
			end
		end
		parts = if best then { best } else parts
	end
	if #parts == 0 or #parts > 90 or not parts[1].Anchored then
		return
	end
	moving[thing] = true
	for i, part in parts do
		frames[i] = part.CFrame
	end
	local eye = workspace.CurrentCamera.CFrame.LookVector * Vector3.new(1, 0, 1)
	eye = if eye.Magnitude > 0.1 then eye.Unit else Vector3.zAxis
	local side = eye:Cross(Vector3.yAxis)
	local turn, push = 0, Vector3.zero
	if way == "turn" then
		turn = if #parts == 1 then 42 else 5
	elseif way == "read" then
		turn, push = -7, eye * -0.12 + Vector3.yAxis * 0.05
	elseif way == "open" then
		turn = 2.5
	elseif way == "cut" then
		push = side * 0.16
	else
		push = eye * 0.12
	end
	local begin, long = os.clock(), if way == "cut" then 0.18 else 0.34
	while os.clock() - begin < long do
		local k = S.rules.swing((os.clock() - begin) / long)
		local move = CFrame.new(at + push * k) * CFrame.fromAxisAngle(side, math.rad(turn * k)) * CFrame.new(-at)
		for i, part in parts do
			part.CFrame = move * frames[i]
		end
		RunService.RenderStepped:Wait()
	end
	for i, part in parts do
		part.CFrame = frames[i]
	end
	moving[thing] = nil
end
-- The arm of the own figure reaches for the place. In the first person it is
-- shown for that moment, otherwise nobody would see who did it.
local function reach(who: Player, at: Vector3)
	local character = who.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local hand, arm = character and character:FindFirstChild("RightHand"), character and character:FindFirstChild("RightUpperArm")
	-- Seen from the own eyes the own hands do it.
	if who == player and S.hands and S.hands:Shown() then
		return
	end
	if not S.cfg.hand or not character or not human or not hand or not arm or human:FindFirstChild("Reach") then
		return
	end
	local goal = Instance.new("Attachment")
	goal.Name = "ReachGoal"
	goal.WorldPosition = at
	goal.Parent = workspace.Terrain
	local ik = Instance.new("IKControl")
	ik.Name = "Reach"
	ik.Type = Enum.IKControlType.Position
	ik.ChainRoot, ik.EndEffector, ik.Target = arm, hand, goal
	ik.SmoothTime = 0.05
	ik.Weight = 0
	ik.Parent = human
	local own = who == player
	local begin, long = os.clock(), 0.55
	while os.clock() - begin < long and character.Parent do
		ik.Weight = S.rules.swing((os.clock() - begin) / long)
		if own then
			for _, name in { "RightHand", "RightLowerArm", "RightUpperArm" } do
				local part = character:FindFirstChild(name)
				if part and part:IsA("BasePart") then
					part.LocalTransparencyModifier = 0
				end
			end
		end
		RunService.RenderStepped:Wait()
	end
	ik:Destroy()
	goal:Destroy()
end
local function used(prompt: ProximityPrompt, who: Player)
	-- Whatever was used up may be gone already.
	if not prompt.Parent then
		return
	end
	local at = place(prompt)
	local way = S.rules.motion(prompt.ActionText)
	if who == player and S.hands and S.cfg.hand then
		local on, normal, long = surface(prompt)
		S.hands:Hit(S.hands:Way(tostring(prompt:GetAttribute("Way") or prompt.ActionText), long), on, normal)
	end
	task.spawn(reach, who, at)
	if way == "take" then
		task.spawn(take, prompt, who)
	elseif not prompt:GetAttribute("Still") then
		task.spawn(nudge, prompt, way)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/touch"]
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	S.hands = ctx.systems["player/hands"]
end
-- For buttons the screen side of a game makes itself: above the middle of a plate.
function S:Plate(prompt: ProximityPrompt, plate: BasePart)
	prompt.Style = Enum.ProximityPromptStyle.Custom
	prompt:SetAttribute("At", plate.CFrame:VectorToObjectSpace(Vector3.yAxis * (plate.Size.Y / 2 + 0.9)))
end
-- Which button Roblox may offer. It takes the nearest one, so a note beside the seat
-- of a pilot would hold back everything else for a whole flight.
local prompts: { [ProximityPrompt]: number } = {}
local function known(one: Instance)
	if one:IsA("ProximityPrompt") and not prompts[one] then
		prompts[one] = one.MaxActivationDistance
	end
end
local function yield()
	local body = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not body or not body:IsA("BasePart") then
		return
	end
	local mark = player:GetAttribute("CallAt") or player:GetAttribute("NowAt") or player:GetAttribute("FocusAt")
	local offers, of = {}, {}
	for prompt, full in prompts do
		local part = prompt.Parent
		if part and part:IsA("BasePart") then
			-- A distance the game has changed itself is the new full one.
			if prompt.MaxActivationDistance > 0 and prompt.MaxActivationDistance ~= full then
				full = prompt.MaxActivationDistance
				prompts[prompt] = full
			end
			local o = {
				aside = prompt:GetAttribute("Aside") == true,
				called = prompt.Enabled and typeof(mark) == "Vector3" and (part.Position - mark).Magnitude < 2.5,
				far = (part.Position - body.Position).Magnitude,
				reach = full,
				on = prompt.Enabled,
			}
			table.insert(offers, o)
			of[prompt] = o
		elseif not prompt:IsDescendantOf(game) then
			prompts[prompt] = nil
		end
	end
	local steering = player:GetAttribute("EyesAhead") == true
	for prompt, o in of do
		local want = if o.far < o.reach + 6 and S.rules.waits(o, offers, steering) then 0 else o.reach
		if prompt.MaxActivationDistance ~= want then
			prompt.MaxActivationDistance = want
		end
	end
end
function S:Start()
	for _, one in workspace:GetDescendants() do
		known(one)
	end
	workspace.DescendantAdded:Connect(known)
	task.spawn(function()
		while true do
			task.wait(0.2)
			yield()
		end
	end)
	Prompts.PromptShown:Connect(function(prompt: ProximityPrompt, input: Enum.ProximityPromptInputType)
		if prompt.Style == Enum.ProximityPromptStyle.Custom and not shown[prompt] and prompt.Parent then
			shown[prompt] = draw(prompt, input)
		end
	end)
	Prompts.PromptHidden:Connect(hide)
	Prompts.PromptButtonHoldBegan:Connect(function(prompt: ProximityPrompt)
		fill(prompt, true)
		if S.hands and S.cfg.hand and prompt.HoldDuration > 0.1 and prompt.Parent then
			local on, normal, long = surface(prompt)
			S.hands:Begin(S.hands:Way(tostring(prompt:GetAttribute("Way") or prompt.ActionText), long), on, normal)
		end
	end)
	Prompts.PromptButtonHoldEnded:Connect(function(prompt: ProximityPrompt)
		fill(prompt, false)
		if S.hands then
			S.hands:Let()
		end
	end)
	Prompts.PromptTriggered:Connect(function(prompt: ProximityPrompt, who: Player)
		if who == player or who == nil then
			used(prompt, player)
		end
	end)
	S.net.Message:Connect(function(topic: string, data: any)
		if topic ~= "touch" then
			return
		end
		local who = Players:GetPlayerByUserId(data.by)
		if who and who ~= player and typeof(data.prompt) == "Instance" and data.prompt.Parent then
			used(data.prompt, who)
		end
	end)
end
return S
