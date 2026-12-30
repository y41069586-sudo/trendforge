--!strict
local player = game:GetService("Players").LocalPlayer
local TweenService = game:GetService("TweenService")
local Prompts = game:GetService("ProximityPromptService")
local S = {} :: any
local tones: { [string]: Color3 } = {
	HP = Color3.fromRGB(255, 92, 82),
	Stamina = Color3.fromRGB(95, 208, 255),
	Battery = Color3.fromRGB(255, 210, 63),
	Coins = Color3.fromRGB(255, 200, 48),
	Rate = Color3.fromRGB(140, 224, 74),
	Power = Color3.fromRGB(255, 122, 92),
	Stars = Color3.fromRGB(255, 255, 255),
	Luck = Color3.fromRGB(120, 235, 110),
	Level = Color3.fromRGB(255, 150, 60),
}

local pictures = { Coins = "coin", Rate = "coins", Power = "dumbbell", Bag = "bag", Luck = "luck", Stars = "star" }

local function plate(parent: Instance, size: UDim2, position: UDim2, anchor: Vector2?): Frame
	local f = Instance.new("Frame")
	f.Size = size
	f.Position = position
	f.AnchorPoint = anchor or Vector2.zero
	S.style:Panel(f)
	f.Parent = parent
	return f
end
local function words(parent: Instance, size: UDim2, position: UDim2, max: number, heavy: boolean?): TextLabel
	local l = Instance.new("TextLabel")
	l.Size = size
	l.Position = position
	l.BackgroundTransparency = 1
	S.style:Text(l, if heavy then "value" else "body")
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextScaled = true
	l.TextWrapped = true
	l.Text = ""
	local cap = Instance.new("UITextSizeConstraint")
	cap.MinTextSize = 12
	cap.MaxTextSize = max
	cap.Parent = l
	l.Parent = parent
	return l
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/hud"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.modes = ctx.systems["camera/modes"]
end
function S:Start()
	local accent = Color3.fromHex(S.cfg.accent)
	local style = S.style
	local size: number = style.size
	-- Loud games carry their numbers large and free over the world.
	local free = style.presence == "loud"
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Status"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")

	-- One row per value, stacked in the upper left, away from touch controls.
	local rows: { [string]: { frame: Frame, fill: Frame?, text: TextLabel, last: number } } = {}
	local function row(key: string, bar: boolean)
		local high = math.floor((if key == "Aim" then 28 elseif bar then 24 else 32) * size)
		local frame = plate(gui, UDim2.fromOffset(math.floor((if key == "Aim" then 232 elseif bar then 158 else 112) * size), high), UDim2.fromOffset(12, 8))
		local corner = UDim.new(0, math.min(style.cfg.corner, high / 2))
		local shape = frame:FindFirstChildOfClass("UICorner")
		if shape then
			shape.CornerRadius = corner
		end
		frame.Name = key
		local fill: Frame? = nil
		if bar then
			local f = Instance.new("Frame")
			f.Name = "Fill"
			-- A quiet game has no candy colours, its bars wear its own two tones.
			local tone: Color3 = tones[key] or accent
			if style.presence == "quiet" then
				local own: Color3 = if key == "HP" then style.colors.second else accent
				local panel: Color3 = style.colors.panel
				tone = own:Lerp(panel, 0.45)
			end
			f.BackgroundColor3 = tone
			f.BorderSizePixel = 0
			f.Size = UDim2.fromScale(1, 1)
			local round = Instance.new("UICorner")
			round.CornerRadius = corner
			round.Parent = f
			f.Parent = frame
			fill = f
		elseif S.icons and pictures[key] and style.cfg.gloss > 0 then
			-- Strength can be speed, luck or anything else a game trains.
			local name = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):GetAttribute("PowerName")
			local view = S.icons:Make(frame, if key == "Power" and name then S.icons.rules.face(name, "dumbbell") else pictures[key])
			view.AnchorPoint = Vector2.new(0, 0.5)
			view.Position = UDim2.fromScale(0, 0.5)
			view.Size = UDim2.fromOffset(high + 6, high + 6)
		else
			-- A little stack of bricks instead of an uploaded icon.
			for i = 0, 1 do
				local brick = Instance.new("Frame")
				brick.Name = "Brick" .. i
				brick.Size = UDim2.fromOffset(14 - i * 4, 6)
				brick.Position = UDim2.fromOffset(10 + i * 2, high / 2 + 1 - i * 7)
				brick.BackgroundColor3 = tones[key] or accent
				brick.BorderSizePixel = 0
				brick.Parent = frame
			end
		end
		local text = words(
			frame,
			if bar then UDim2.new(1, -16, 1, -8) else UDim2.new(1, -42, 1, -10),
			if bar then UDim2.fromOffset(8, 4) else UDim2.fromOffset(math.max(34, high + 9), 5),
			if bar then 14 else math.floor(20 * size),
			not bar
		)
		if free and not bar then
			frame.BackgroundTransparency = 1
			local edge = frame:FindFirstChildOfClass("UIStroke")
			if edge then
				edge:Destroy()
			end
			style:Loose(text, "value")
			text.TextColor3 = tones[key] or text.TextColor3
		end
		if bar then
			style:Loose(text)
			-- The words lie over the filled and over the empty part. On a pale plate
			-- white letters were gone as long as the bar was empty.
			frame.BackgroundColor3 = frame.BackgroundColor3:Lerp(Color3.fromRGB(16, 18, 24), 0.78)
			text.TextColor3 = Color3.fromRGB(250, 247, 240)
		end
		rows[key] = { frame = frame, fill = fill, text = text, last = -1 }
		return rows[key]
	end

	local goal = plate(gui, UDim2.new(0.44, 0, 0, 58), UDim2.new(0.5, 0, 0, 8), Vector2.new(0.5, 0))
	goal.Name = "Goal"
	local widest = Instance.new("UISizeConstraint")
	widest.MaxSize = Vector2.new(460, 90)
	widest.Parent = goal
	local from = 14
	local badge: ImageLabel? = nil
	if style:Painted() then
		-- A sign one recognises at once instead of a line.
		from = 58
		local new = style:Badge(goal, "flag", accent)
		new.AnchorPoint = Vector2.new(0, 0.5)
		new.Position = UDim2.new(0, 10, 0.5, 0)
		new.Size = UDim2.fromOffset(40, 40)
		badge = new
	end
	-- A task is read once. Then the card gets small and leaves the view to the game.
	local told = { text = "", at = 0, count = 0 }
	-- What the first moments of this player know: seconds since the title, a first try.
	local played, used = 0, false
	for _, name in { "PromptTriggered", "PromptButtonHoldBegan" } do
		(Prompts :: any)[name]:Connect(function(_, who: Player?)
			used = used or who == nil or who == player
		end)
	end
	-- What somebody starts with is no news, but the first goal is: it says what
	-- the game is about. It stays until it was read, also in a game that shows little.
	style:Quiet("Goal", "")
	local title = words(goal, UDim2.new(1, -12 - from, 0.56, -6), UDim2.fromOffset(from, 6), 18)
	title.Name = "Title"
	local hint = words(goal, UDim2.new(1, -12 - from, 0.44, -4), UDim2.new(0, from, 0.56, 0), 13)
	hint.Name = "Hint"
	hint.TextColor3 = style.colors.soft

	local round = plate(gui, UDim2.fromOffset(196, 30), UDim2.new(1, -12, 0, 8), Vector2.new(1, 0))
	round.Name = "Round"
	local clock = words(round, UDim2.new(1, -20, 1, -8), UDim2.fromOffset(10, 4), 15)

	local score = plate(gui, UDim2.fromOffset(196, 30), UDim2.new(1, -12, 0, 44), Vector2.new(1, 0))
	score.Name = "Score"
	local points = words(score, UDim2.new(1, -20, 1, -8), UDim2.fromOffset(10, 4), 15)

	local shown: { GuiObject } = {}
	local camera = workspace.CurrentCamera
	local function arrange()
		local low = S.cfg.stats == "bottom"
		-- On a phone the stick of Roblox takes the lower left corner.
		local small = low and camera ~= nil and camera.ViewportSize.Y < 500
		-- On a narrow screen the card of the goal reaches into both upper corners.
		local card: number = 14 + goal.Size.Y.Offset
		local wide: number = if camera then camera.ViewportSize.X else 1280
		local beside: number = (wide - math.min(widest.MaxSize.X, wide * 0.44)) / 2
		-- What stands on the right gets slimmer, and only goes below it where that is not enough.
		local slim: number = math.min(196, math.floor(beside - 20))
		local right: number = if slim < 130 then card else 8
		for i, one in { round, score } do
			one.Size = UDim2.fromOffset(if slim < 130 then 196 else slim, 30)
			one.Position = UDim2.new(1, -12, 0, right + (i - 1) * 36)
		end
		local y: number = 8
		if small and (round.Visible or score.Visible) then
			y = right + (if score.Visible then 72 else 36)
		end
		for i = 1, #shown do
			-- From below the first row is the lowest, from above it is the last.
			local frame: GuiObject = shown[if small then #shown + 1 - i else i]
			local box: UDim2 = frame.Size
			-- Wide rows go below the card of the goal.
			local near = not low and 20 + box.X.Offset > beside
			if (near or small and box.X.Offset > 130) and y < card then
				y = card
			end
			frame.Position = if small
				then UDim2.new(1, -12 - box.X.Offset, 0, y)
				elseif low then UDim2.new(0, 12, 1, -y - box.Y.Offset)
				else UDim2.fromOffset(12, y)
			y += box.Y.Offset + 6
		end
	end
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(arrange)
	end
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	while gui.Parent do
		local character = player.Character
		local h = character and character:FindFirstChildOfClass("Humanoid")
		local values = {
			-- Full health is no news and would only cover the view.
			HP = if h and h.Health < h.MaxHealth - 0.5 then h.Health else nil,
			HPMax = h and h.MaxHealth,
			Charge = root:GetAttribute("Charge"),
			Stamina = player:GetAttribute("Stamina"),
			Battery = player:GetAttribute("Battery"),
			Coins = player:GetAttribute("Coins"),
			Rate = player:GetAttribute("Rate"),
			Power = player:GetAttribute("Power"),
			Bag = player:GetAttribute("Bag"),
			Stars = root:GetAttribute("TeamStars"),
			Luck = player:GetAttribute("Luck"),
			Level = player:GetAttribute("LevelPoints"),
			LevelMax = player:GetAttribute("LevelMax"),
			Aim = player:GetAttribute("Aim") or root:GetAttribute("Aim"),
			AimHave = player:GetAttribute("AimHave") or root:GetAttribute("AimHave"),
			AimNeed = player:GetAttribute("AimNeed") or root:GetAttribute("AimNeed"),
		}
		shown = {}
		local seen = {}
		for _, v in S.rules.rows(values) do
			local r = rows[v.key] or row(v.key, v.share ~= nil)
			seen[v.key] = true
			-- A quiet game shows a value while it moves, or when it runs low.
			r.frame.Visible = style:Quiet(v.key, math.floor(v.value), v.share ~= nil and v.share < 0.35)
			if not r.frame.Visible then
				r.last = v.value
				continue
			end
			table.insert(shown, r.frame)
			if v.share then
				local name = if v.key == "Charge" then S.rules.title(root:GetAttribute("ChargeName")) else v.key
				r.text.Text = if v.key == "Aim"
					then S.rules.aim(v.value, tonumber(values.AimNeed) or 1, tostring(values.Aim))
					elseif v.key == "Level"
					then `{player:GetAttribute("LevelName") or "Level " .. tostring(player:GetAttribute("Level") or 1)}   {S.rules.short(v.value)}/{S.rules.short(values.LevelMax or 1)}`
					else name .. " " .. math.floor(v.value)
				if v.key == "Aim" and v.value > r.last and r.last >= 0 then
					style:Pop(r.frame, 1.1)
				end
				if r.fill and r.last ~= v.value then
					TweenService:Create(r.fill, TweenInfo.new(0.25), { Size = UDim2.fromScale(v.share, 1) }):Play()
				end
			else
				r.text.Text = if v.key == "Coins"
					then S.rules.short(v.value)
					elseif v.key == "Rate" then `+{S.rules.short(v.value)}/s`
					elseif v.key == "Luck" then `{S.rules.short(v.value)}x`
					elseif S.icons and pictures[v.key] then S.rules.short(v.value)
					else v.key .. " " .. S.rules.short(v.value)
				if v.value > r.last and r.last >= 0 then
					style:Pop(r.frame, 1.16)
				end
			end
			r.last = v.value
		end
		for key, r in rows do
			if not seen[key] then
				r.frame.Visible = false
			end
		end
		arrange()

		local number = root:GetAttribute("RoundNumber")
		round.Visible = number ~= nil and style.presence ~= "none"
		if number then
			local phase = tostring(root:GetAttribute("RoundState"))
			local state = if root:GetAttribute("RoundPaused")
				then "Waiting for team"
				elseif phase == "Won" then "Victory"
				elseif phase == "Lost" then "Time up"
				elseif phase == "Draw" then "Draw"
				elseif phase == "Reward" then "+1 team star"
				elseif phase == "Intermission" then "Next round"
				elseif phase == "Intro" then "Get ready"
				else "Round " .. tostring(number)
			local left = tonumber(root:GetAttribute("RoundTimeLeft")) or 0
			clock.Text = state .. "  " .. S.rules.clock(left)
			clock.TextColor3 = if phase == "Playing" and left <= 10 then tones.HP else style.colors.ink
		end

		local standing = S.rules.score(
			root:GetAttribute("Team1"),
			root:GetAttribute("Team2"),
			root:GetAttribute("Score1"),
			root:GetAttribute("Score2")
		)
		score.Visible = standing ~= nil and number ~= nil
		points.Text = standing or ""

		-- A personal goal wins over the goal of the whole server.
		local own = player:GetAttribute("Objective")
		local source: Instance = if type(own) == "string" and own ~= "" then player else root
		-- Something urgent takes the card for a while without fighting over it. A
		-- moment such as a ride wins over what the main action keeps saying.
		-- A call of ui/guide comes only while nothing new is being said.
		local call = player:GetAttribute("Call")
		local settling = S.rules.settling(
			played,
			used or player:GetAttribute("RunStart") ~= nil,
			player:GetAttribute("Danger") == true
		)
		-- Only over something else to do. A goal of one's own is the first thing to
		-- try and holds both back, what the main action says holds back a moment.
		-- ui/guide lays its way by the same mark.
		local mine = type(own) == "string" and own ~= ""
		local other = player:GetAttribute("Focus") or source:GetAttribute("Objective")
		settling = settling and (mine or (type(other) == "string" and other ~= ""))
		player:SetAttribute("Settling", if not settling then nil elseif mine then "all" else "now")
		if settling then
			call = nil
		end
		local moment = call or (if settling then nil else player:GetAttribute("Now"))
		local during = type(moment) == "string" and moment ~= ""
		local focus = if during then moment elseif settling and mine then nil else player:GetAttribute("Focus")
		local urgent = type(focus) == "string" and focus ~= ""
		local text = if urgent then focus :: string else tostring(source:GetAttribute("Objective") or "")
		local more = tostring((
				if during
					then (if call then nil else player:GetAttribute("NowHint"))
					elseif urgent then player:GetAttribute("FocusHint")
					else source:GetAttribute("Hint")
			) or "")
		-- Counters and clocks in a task are no new task.
		local plain = (text .. more):gsub("%d+", "#")
		if plain ~= told.text then
			told = { text = plain, at = os.clock(), count = told.count + (if text ~= "" then 1 else 0) }
			if text ~= "" then
				style:Pop(goal, 1.06)
			end
		end
		-- In a hiding place only that place speaks: "run" and "hide" in turns helps nobody.
		local tucked = player:GetAttribute("Hidden") == true or player:GetAttribute("Gripping") == true
		-- A moment the game shows is looked at, not worked through.
		tucked = tucked or S.modes ~= nil and S.modes:Showing()
		local away = player:GetAttribute("RisebrickTitle") == true or player:GetAttribute("Covered") == true or tucked
		if away then
			told.at = os.clock()
		else
			played += S.cfg.refresh
		end
		local first = told.count <= 1 and os.clock() - told.at < 25
		local small = not urgent and os.clock() - told.at > S.cfg.card
		title.Text = text
		hint.Text = more
		hint.Visible = more ~= "" and not small
		-- Whoever looks through a windscreen needs the middle of the view.
		local aside = player:GetAttribute("EyesAhead") == true
		-- Long goals get a taller card instead of tiny letters, a narrow one sooner.
		local fit = if aside then 0.52 else 1
		local long = #text > 34 * fit or #more > 38 * fit
		goal.Size = UDim2.new(0.44, 0, 0, if #more > 90 * fit then 90 elseif long then 74 else 58)
		local share = if #more > 90 * fit then 0.38 elseif #more > 38 * fit then 0.46 else 0.56
		title.Size = if more ~= "" then UDim2.new(1, -12 - from, share, -6) else UDim2.new(1, -12 - from, 1, -12)
		title.Position = UDim2.fromOffset(from, 6)
		hint.Size = UDim2.new(1, -12 - from, 1 - share, -4)
		hint.Position = UDim2.new(0, from, share, 0)
		goal.Visible = text ~= "" and player:GetAttribute("Boarding") == nil and not away and style:Quiet("Goal", text .. more .. S.rules.again(os.clock() - told.at, urgent), first)
		if badge then
			badge.Visible = not small
		end
		if small then
			-- Wide letters need a second line, narrow ones stay on one.
			local letters = utf8.len(text) or #text
			goal.Size = UDim2.fromOffset(math.clamp(letters * 8.4 + 24, 90, 300), if letters > 22 then 12 + 15 * math.max(2, math.ceil(letters * 8.4 / 276)) else 28)
			title.Position, title.Size = UDim2.fromOffset(10, 4), UDim2.new(1, -20, 1, -8)
		end
		goal.AnchorPoint = Vector2.new(if aside then 0 else 0.5, 0)
		goal.Position = if aside then UDim2.fromOffset(12, 8) else UDim2.new(0.5, 0, 0, 8)
		goal.Size = if aside and not small then UDim2.new(0.3, 0, 0, goal.Size.Y.Offset) else goal.Size
		task.wait(S.cfg.refresh)
	end
end
return S
