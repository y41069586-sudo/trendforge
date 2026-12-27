--!strict
-- What somebody found is gone for them alone. Close to a thing nobody has found
-- yet a line and a tone say how close, so searching is no guessing.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local spots: { BasePart? } = {}
local pill: Frame
local words: TextLabel
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.world = ctx.world
	S.rules = ctx.shared["world/secrets"]
	S.style = ctx.systems["ui/style"]
	S.dock = ctx.systems["ui/dock"]
	S.feel = ctx.systems["fx/feel"]
	S.net = ctx.systems["core/net"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function have(i: number): boolean
	return table.find(string.split(tostring(player:GetAttribute("Secrets") or ""), ","), tostring(i)) ~= nil
end
-- A thing and everything that belongs to it, also a smooth figure made later.
local function show(first: BasePart, name: string, on: boolean)
	local home = first.Parent
	for _, part in if home then home:GetChildren() else {} do
		if part:IsA("BasePart") and (part.Name == name or part.Name:sub(1, #name + 1) == name .. "_") and part.Transparency < 1 then
			part.LocalTransparencyModifier = if on and not part:GetAttribute("Covered") then 0 else 1
			part.CanCollide = part.CanCollide and on
		end
	end
	local prompt = first:FindFirstChildOfClass("ProximityPrompt")
	if prompt then
		prompt.Enabled = on
	end
end
local function tier(): number
	return tonumber(player:GetAttribute("SecretTier")) or 1
end
-- Only what can be found right now is there to be seen.
local function hidden(i: number): boolean
	return S.cfg.finds[i].tier == tier() and not have(i)
end
local function clear()
	for i, first in spots do
		if first then
			show(first, "Find" .. i, hidden(i))
		end
	end
end
local function fill(body: ScrollingFrame, _window: any)
	local dock, style, cfg = S.dock, S.style, S.cfg
	dock:List(body)
	local signs: { [string]: string } = {}
	for _, r in S.world.rooms do
		-- The sign there carries the name of the game, which is no place.
		signs[r.id] = if r.id == S.world.spawn then "Where you start" else r.sign or r.id
	end
	local n, now = 0, tier()
	for i in cfg.finds do
		n += if have(i) then 1 else 0
	end
	-- Later tiers are a promise, not a list of things nobody can find yet.
	local later = 0
	for _, find in cfg.finds do
		later += if find.tier > now then 1 else 0
	end
	local vault = cfg.sealed ~= "" and signs[cfg.sealed]
	local more = cfg.need - n
	local head = dock:Label(
		body,
		"title",
		`Found {n} of {#cfg.finds}` .. (if vault and more > 0 then `, {more} more open {vault}` elseif later > 0 then ", better ones follow" else ""),
		UDim2.new(1, -14, 0, 28),
		UDim2.new(),
		20
	)
	head.Name = "Count"
	head.LayoutOrder = 0
	head.TextXAlignment = Enum.TextXAlignment.Left
	local dull = style.colors.panel:Lerp(style.colors.ink, 0.08)
	for i, find in cfg.finds do
		local got = have(i)
		if find.tier > now then
			continue
		end
		local row, color = dock:Row(body, {
			-- What is still missing stands first, that is what one opens this for.
			order = i + (if got then 100 else 0),
			title = if got then find.name else signs[find.area] or "Somewhere",
			about = find.hint,
			icon = if got then "star" else "key",
			color = if got then nil else dull:Lerp(Color3.new(0, 0, 0), 0.35),
			tone = if got then nil else dull,
			side = 100,
		})
		row.Name = "Secret" .. i
		-- A hint needs two lines on a phone.
		row.Size += UDim2.fromOffset(0, 18)
		local hint = row:FindFirstChild("About") :: TextLabel
		hint.Size += UDim2.fromOffset(0, 20)
		hint.TextWrapped = true
		local note = dock:Print(row, color, "title", if got then "Found" elseif find.coins > 0 then `+{S.short(find.coins)}` else "", UDim2.new(), UDim2.new(), 17)
		dock:Side(note, 80, 30)
	end
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Secrets"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui:SetAttribute("Under", true)
	gui.Parent = player:WaitForChild("PlayerGui")
	pill = Instance.new("Frame")
	pill.Name = "Near"
	pill.AnchorPoint = Vector2.new(0.5, 0)
	-- Right below the card of the goal, which is never taller than this.
	pill.Position = UDim2.new(0.5, 0, 0, 104)
	pill.Size = UDim2.fromOffset(150, 34)
	pill.Visible = false
	S.style:Panel(pill, "main")
	pill.Parent = gui
	words = Instance.new("TextLabel")
	words.Name = "Words"
	words.Size = UDim2.new(1, -16, 1, -10)
	words.Position = UDim2.fromOffset(8, 5)
	words.BackgroundTransparency = 1
	words.TextScaled = true
	S.style:Text(words, "title")
	words.Text = ""
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = 20
	cap.Parent = words
	words.Parent = pill
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for i in S.cfg.finds do
		spots[i] = map:FindFirstChild(`Find{i}_P0`, true) :: BasePart?
	end
	local window = S.dock:Window({ id = "Secrets", label = S.style:Words("Secrets"), icon = "key", order = 3, fill = fill })
	build()
	S.net.Message:Connect(function(topic: string, data: any)
		if topic ~= "treasure" or typeof(data.part) ~= "Instance" then
			return
		end
		show(data.part, data.part.Name, false)
		task.delay(data.seconds, function()
			show(data.part, data.part.Name, true)
		end)
	end)
	for _, name in { "Secrets", "SecretTier" } do
		player:GetAttributeChangedSignal(name):Connect(function()
			clear()
			window:Refresh()
		end)
	end
	-- The sealed area opens only for those who found enough.
	local vault = if S.cfg.sealed ~= "" then map:FindFirstChild(S.cfg.sealed) else nil
	if vault then
		local function update()
			local open = player:GetAttribute("Open_" .. S.cfg.sealed) == true
			for i = 1, 4 do
				local wall = vault:WaitForChild("Barrier" .. i) :: BasePart
				wall.CanCollide = not open
				wall.LocalTransparencyModifier = if open then 1 else 0
			end
			local prompt = vault:WaitForChild("Price"):FindFirstChildOfClass("ProximityPrompt")
			if prompt then
				prompt.Enabled = not open
			end
		end
		player:GetAttributeChangedSignal("Open_" .. S.cfg.sealed):Connect(update)
		update()
	end
	local before, beat = 0, 0
	while true do
		task.wait(0.3)
		beat += 1
		if beat % 7 == 1 then
			clear()
		end
		local body = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		local human = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		local least = math.huge
		-- Nobody searches from a driving seat.
		if body and body:IsA("BasePart") and human and not human.SeatPart and player:GetAttribute("RisebrickTitle") ~= true then
			for i, first in spots do
				if first and hidden(i) then
					least = math.min(least, (first.Position - body.Position).Magnitude)
				end
			end
		end
		local text, heat = S.rules.warmth(least)
		pill.Visible = text ~= nil and S.style.presence ~= "none"
		if text and words.Text ~= text then
			words.Text = text
			local cold, hot = S.style.colors.ink, Color3.fromRGB(255, 122, 60)
			words.TextColor3 = cold:Lerp(hot, heat / 3)
			S.style:Pop(pill, 1.12)
		end
		if heat > 0 and (heat > before or beat % (12 - heat * 3) == 0) then
			S.feel:Note(heat * 5 - 3, 0.14 + heat * 0.05)
		end
		before = heat
	end
end
return S
