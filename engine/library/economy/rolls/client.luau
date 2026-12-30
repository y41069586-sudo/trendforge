--!strict
-- The window with the button, the honest odds and the book of what was found.
-- What was drawn is shown around the own body, stronger the rarer it is.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local busy, auto = false, false
local window: any
local button: TextButton?
local top: TextLabel?

local function book(): { [string]: boolean }
	local out: { [string]: boolean } = {}
	for key in string.gmatch(tostring(player:GetAttribute("RollBook") or ""), "[^,]+") do
		out[key] = true
	end
	return out
end
local function count(): number
	return tonumber(player:GetAttribute("RollCount")) or 0
end
local function line(): string
	local left = S.rules.until_(count(), S.cfg.luckyEvery)
	local wears = player:GetAttribute("RollName")
	local mine = if wears then `You wear {wears}` else `Your first {S.cfg.name} waits`
	if left < 0 then
		return mine
	elseif left == 0 then
		return `{mine}. This roll has {S.cfg.lucky}x luck!`
	end
	return `{mine}. {S.cfg.lucky}x luck in {left} rolls`
end
local why: { [string]: string } = { rest = "Wait a moment", coins = "Not enough coins", place = "Not allowed where you live" }
local function press()
	if busy then
		return
	end
	busy = true
	S.net:Ask("roll", {}, function(ok)
		if not ok then
			busy = false
			if S.no ~= "rest" then
				auto = false
			end
		end
	end)
end
-- The names run past and slow down, the one that was drawn stays.
local function show(kind: any, first: boolean, best: boolean)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local grade = S.spectacle:Grade(kind.odds, nil)
	local color = Color3.fromHex(kind.color)
	local quick = S.style:Still() or (auto and grade < 3)
	if button and not quick then
		for step = 1, 9 do
			local any = S.list[(step * 5 + kind.odds) % #S.list + 1]
			if button and button.Parent then
				button.Text = any.name
			end
			if S.feel then
				S.feel:Note(step - 6, 0.25)
			end
			task.wait(0.03 + step * step * 0.0022)
		end
	end
	if button and button.Parent then
		button.Text = kind.name
		S.style:Pop(button, 1.12)
	end
	if root and root:IsA("BasePart") and grade >= 2 then
		-- Rare things leave the window, so one sees them happen to oneself.
		if grade >= 3 and window.frame then
			window:Close()
		end
		local ground = CFrame.new(root.Position - Vector3.new(0, 3, 0)) * root.CFrame.Rotation
		if grade >= 3 then
			S.spectacle:Charge(workspace, ground, color, grade, 1)
			task.wait(1)
		end
		S.spectacle:Burst(workspace, ground, color, grade, kind.odds, 2)
	end
	if first or grade >= 3 then
		S.notify:Show(`{if first then "New: " else ""}{kind.name}, 1 in {S.short(kind.odds)}{if best then ". You wear it now" else ""}`, "info")
	end
	task.wait(if quick then 0.15 else 0.7)
end
-- A ball of light, with more rings the rarer it is. Only its shade while missing.
local function orb(parent: Instance, own: Color3, got: boolean, grade: number)
	local shade = Color3.fromRGB(12, 13, 20)
	local white = Color3.new(1, 1, 1)
	local function ball(size: number, color: Color3, clear: number): Frame
		local f = Instance.new("Frame")
		f.Name = "Orb"
		f.AnchorPoint = Vector2.new(0.5, 0.5)
		f.Position = UDim2.new(0.5, 0, 0, 34)
		f.Size = UDim2.fromOffset(size, size)
		f.BackgroundColor3 = color
		f.BackgroundTransparency = clear
		f.BorderSizePixel = 0
		local round = Instance.new("UICorner")
		round.CornerRadius = UDim.new(1, 0)
		round.Parent = f
		f.Parent = parent
		return f
	end
	local tone = if got then own else own:Lerp(shade, 0.72)
	for ring = grade, 2, -1 do
		ball(34 + ring * 5, tone, if got then 0.86 else 0.93)
	end
	local heart = ball(34, tone, 0)
	local light = Instance.new("UIGradient")
	light.Rotation = 60
	light.Color = ColorSequence.new(if got then tone:Lerp(white, 0.55) else tone:Lerp(white, 0.08), tone:Lerp(shade, 0.25))
	light.Parent = heart
	heart.BackgroundColor3 = white
end
local function fill(body: Instance)
	local dock, style = S.dock, S.style
	dock:List(body)
	local head = dock:Label(body, "title", line(), UDim2.new(1, -12, 0, 26), UDim2.new(), 18)
	head.Name = "Luck"
	head.LayoutOrder = 1
	top = head
	local row = Instance.new("Frame")
	row.Name = "Buttons"
	row.BackgroundTransparency = 1
	row.Size = UDim2.new(1, -14, 0, 58)
	row.LayoutOrder = 2
	row.Parent = body
	local text = if S.cfg.price > 0 then `{S.cfg.verb} for {S.short(S.cfg.price)}` else S.cfg.verb
	local main = dock:Action(row, text, true, press)
	main.Name = "Roll"
	main.Size = UDim2.new(1, -112, 1, -6)
	main.Position = UDim2.new()
	button = main
	local again: TextButton
	again = dock:Action(row, if auto then "Auto on" else "Auto", auto, function()
		auto = not auto
		again.Text = if auto then "Auto on" else "Auto"
		if auto then
			press()
		end
	end)
	again.Name = "Auto"
	again.Size = UDim2.new(0, 102, 1, -6)
	again.Position = UDim2.new(1, -102, 0, 0)
	local have = book()
	local chances = S.rules.chances(S.list, tonumber(player:GetAttribute("RollLuck")) or 1)
	-- Cards in the colour of what they hold. What is still missing is dark, but one
	-- reads what it is and how rare, so there is something to want.
	local grid = Instance.new("Frame")
	grid.Name = "Book"
	grid.BackgroundTransparency = 1
	grid.LayoutOrder = 3
	local columns, high = 4, 144
	grid.Size = UDim2.new(1, -14, 0, math.ceil(#S.list / columns) * (high + 8))
	local cells = Instance.new("UIGridLayout")
	cells.CellSize = UDim2.new(1 / columns, -6, 0, high)
	cells.CellPadding = UDim2.fromOffset(8, 8)
	cells.SortOrder = Enum.SortOrder.LayoutOrder
	cells.Parent = grid
	grid.Parent = body
	local night = Color3.fromRGB(26, 29, 40)
	-- What everybody gets stands first, the rarest is the goal at the end.
	for i = #S.list, 1, -1 do
		local kind = S.list[i]
		local got = have[kind.key] == true
		local own = Color3.fromHex(kind.color)
		local tone = if got then own:Lerp(night, 0.34) else style.colors.panel:Lerp(night, 0.72)
		local f, color = dock:Slab(grid, UDim2.fromScale(1, 1), 1, tone)
		f.Name = "Kind_" .. kind.key
		f.LayoutOrder = #S.list - i
		orb(f, own, got, S.spectacle:Grade(kind.odds, nil))
		local function put(name: string, role: string, words: string, y: number, size: number)
			local l = dock:Print(f, color, role, words, UDim2.new(1, -12, 0, size + 5), UDim2.fromOffset(6, y), size)
			l.Name = name
			l.TextXAlignment = Enum.TextXAlignment.Center
		end
		put("Title", "title", kind.name, 60, 17)
		put("Odds", "soft", S.rules.odds(chances[kind.key]), 82, 14)
		if player:GetAttribute("RollWears") == kind.key then
			put("Worn", "title", "You wear it", 104, 15)
		elseif got then
			local wear = dock:Action(f, "Wear", false, function()
				S.net:Ask("wear", { key = kind.key }, function(ok)
					style:Act(if ok then "buy" else "deny", f)
					window:Refresh()
				end)
			end)
			wear.Name = "Wear"
			wear.AnchorPoint = Vector2.new(0.5, 1)
			wear.Position = UDim2.new(0.5, 0, 1, -7)
			wear.Size = UDim2.new(1, -22, 0, 27)
		elseif kind.coins > 1 then
			put("Pays", "soft", `{kind.coins}x coins`, 104, 14)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/rolls"]
	S.list = S.rules.order(cfg.kinds)
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.notify = ctx.systems["ui/notify"]
	S.feel = ctx.systems["fx/feel"]
	S.spectacle = ctx.systems["fx/spectacle"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	S.net.Message:Connect(function(topic: string, data: any)
		if topic == "rolled" then
			local kind = S.rules.find(S.list, data.key)
			if kind then
				task.spawn(function()
					show(kind, data.first == true, data.best == true)
					busy = false
					window:Refresh()
				end)
			end
		elseif topic == "rollno" then
			S.no = data.why
			if data.why ~= "rest" then
				S.notify:Show(why[data.why] or "Not now", "info")
				if button and button.Parent then
					S.style:Shake(button)
				end
			end
		elseif topic == "rolltell" and data.name ~= player.DisplayName then
			S.notify:Show(`{data.name} got {data.what}, 1 in {S.short(data.odds)}!`, "info")
		end
	end)
end
function S:Start()
	window = S.dock:Window({
		id = "Rolls",
		label = S.cfg.name,
		icon = S.cfg.icon,
		order = 1,
		wide = true,
		title = S.cfg.name,
		fill = fill,
	})
	while true do
		task.wait(S.cfg.rest + 0.2)
		if auto and not busy then
			press()
		end
		local head = top
		if head and head.Parent then
			head.Text = line()
		end
		-- A roll is waiting and nobody has tried it yet.
		window:Badge(if count() == 0 then "!" else nil)
	end
end
return S
