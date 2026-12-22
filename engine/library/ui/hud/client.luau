--!strict
local player = game:GetService("Players").LocalPlayer
local TweenService = game:GetService("TweenService")
local S = {} :: any
local ink = Color3.fromRGB(16, 19, 23)
local paper = Color3.fromRGB(240, 243, 246)
local tones: { [string]: Color3 } = {
	HP = Color3.fromRGB(255, 92, 82),
	Stamina = Color3.fromRGB(95, 208, 255),
	Battery = Color3.fromRGB(255, 210, 63),
	Coins = Color3.fromRGB(255, 200, 48),
	Rate = Color3.fromRGB(140, 224, 74),
	Power = Color3.fromRGB(255, 122, 92),
	Stars = Color3.fromRGB(255, 255, 255),
}

local function plate(parent: Instance, size: UDim2, position: UDim2, anchor: Vector2?): Frame
	local f = Instance.new("Frame")
	f.Size = size
	f.Position = position
	f.AnchorPoint = anchor or Vector2.zero
	f.BackgroundColor3 = ink
	f.BackgroundTransparency = 0.12
	f.BorderSizePixel = 0
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = f
	local edge = Instance.new("UIStroke")
	edge.Color = Color3.new(1, 1, 1)
	edge.Transparency = 0.86
	edge.Thickness = 1
	edge.Parent = f
	f.Parent = parent
	return f
end
local function words(parent: Instance, size: UDim2, position: UDim2, max: number, heavy: boolean?): TextLabel
	local l = Instance.new("TextLabel")
	l.Size = size
	l.Position = position
	l.BackgroundTransparency = 1
	l.TextColor3 = paper
	l.Font = if heavy then Enum.Font.GothamBlack else Enum.Font.GothamBold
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
-- A short swell shows that a number or a goal changed.
local function swell(frame: Frame, amount: number)
	local scale = frame:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = frame
	scale.Scale = amount
	TweenService:Create(scale, TweenInfo.new(0.3, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/hud"]
end
function S:Start()
	local accent = Color3.fromHex(S.cfg.accent)
	local gui = Instance.new("ScreenGui")
	gui.Name = "Status"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")

	-- One row per value, stacked in the upper left, away from touch controls.
	local rows: { [string]: { frame: Frame, fill: Frame?, text: TextLabel, last: number } } = {}
	local function row(key: string, bar: boolean)
		local frame = plate(gui, UDim2.fromOffset(if bar then 158 else 112, if bar then 24 else 32), UDim2.fromOffset(12, 8))
		frame.Name = key
		local fill: Frame? = nil
		if bar then
			local f = Instance.new("Frame")
			f.Name = "Fill"
			f.BackgroundColor3 = tones[key] or accent
			f.BorderSizePixel = 0
			f.Size = UDim2.fromScale(1, 1)
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0, 8)
			corner.Parent = f
			f.Parent = frame
			fill = f
		else
			-- A little stack of bricks instead of an uploaded icon.
			for i = 0, 1 do
				local brick = Instance.new("Frame")
				brick.Name = "Brick" .. i
				brick.Size = UDim2.fromOffset(14 - i * 4, 6)
				brick.Position = UDim2.fromOffset(10 + i * 2, 17 - i * 7)
				brick.BackgroundColor3 = tones[key] or accent
				brick.BorderSizePixel = 0
				brick.Parent = frame
			end
		end
		local text = words(
			frame,
			if bar then UDim2.new(1, -16, 1, -8) else UDim2.new(1, -42, 1, -10),
			if bar then UDim2.fromOffset(8, 4) else UDim2.fromOffset(34, 5),
			if bar then 14 else 20,
			not bar
		)
		if bar then
			text.TextStrokeTransparency = 0.4
		end
		rows[key] = { frame = frame, fill = fill, text = text, last = -1 }
		return rows[key]
	end

	local goal = plate(gui, UDim2.new(0.44, 0, 0, 58), UDim2.new(0.5, 0, 0, 8), Vector2.new(0.5, 0))
	goal.Name = "Goal"
	local widest = Instance.new("UISizeConstraint")
	widest.MaxSize = Vector2.new(460, 58)
	widest.Parent = goal
	local mark = Instance.new("Frame")
	mark.Name = "Mark"
	mark.Size = UDim2.new(0, 4, 1, -16)
	mark.Position = UDim2.fromOffset(9, 8)
	mark.BackgroundColor3 = accent
	mark.BorderSizePixel = 0
	mark.Parent = goal
	local title = words(goal, UDim2.new(1, -34, 0.56, -6), UDim2.fromOffset(22, 6), 18)
	title.Name = "Title"
	local hint = words(goal, UDim2.new(1, -34, 0.44, -4), UDim2.new(0, 22, 0.56, 0), 13)
	hint.Name = "Hint"
	hint.TextColor3 = Color3.fromRGB(176, 184, 193)

	local round = plate(gui, UDim2.fromOffset(196, 30), UDim2.new(1, -12, 0, 8), Vector2.new(1, 0))
	round.Name = "Round"
	local clock = words(round, UDim2.new(1, -20, 1, -8), UDim2.fromOffset(10, 4), 15)

	local score = plate(gui, UDim2.fromOffset(196, 30), UDim2.new(1, -12, 0, 44), Vector2.new(1, 0))
	score.Name = "Score"
	local points = words(score, UDim2.new(1, -20, 1, -8), UDim2.fromOffset(10, 4), 15)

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
		}
		local y = 8
		local seen = {}
		for _, v in S.rules.rows(values) do
			local r = rows[v.key] or row(v.key, v.share ~= nil)
			seen[v.key] = true
			r.frame.Visible = true
			r.frame.Position = UDim2.fromOffset(12, y)
			y += r.frame.Size.Y.Offset + 6
			if v.share then
				local name = if v.key == "Charge" then S.rules.title(root:GetAttribute("ChargeName")) else v.key
				r.text.Text = name .. " " .. math.floor(v.value)
				if r.fill and r.last ~= v.value then
					TweenService:Create(r.fill, TweenInfo.new(0.25), { Size = UDim2.fromScale(v.share, 1) }):Play()
				end
			else
				r.text.Text = if v.key == "Coins"
					then S.rules.short(v.value)
					elseif v.key == "Rate" then `+{S.rules.short(v.value)}/s`
					else v.key .. " " .. S.rules.short(v.value)
				if v.value > r.last and r.last >= 0 then
					swell(r.frame, 1.16)
				end
			end
			r.last = v.value
		end
		for key, r in rows do
			if not seen[key] then
				r.frame.Visible = false
			end
		end

		local number = root:GetAttribute("RoundNumber")
		round.Visible = number ~= nil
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
			clock.TextColor3 = if phase == "Playing" and left <= 10 then tones.HP else paper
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
		local text = tostring(source:GetAttribute("Objective") or "")
		local more = tostring(source:GetAttribute("Hint") or "")
		if text ~= title.Text and text ~= "" then
			swell(goal, 1.06)
		end
		title.Text = text
		hint.Text = more
		hint.Visible = more ~= ""
		title.Size = if more ~= "" then UDim2.new(1, -34, 0.56, -6) else UDim2.new(1, -34, 1, -12)
		goal.Visible = text ~= ""
		task.wait(S.cfg.refresh)
	end
end
return S
