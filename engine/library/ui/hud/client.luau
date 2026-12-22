--!strict
local player = game:GetService("Players").LocalPlayer
local function screen(name: string): ScreenGui
	local gui = Instance.new("ScreenGui")
	gui.Name = name
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	return gui
end
local function label(gui: ScreenGui, y: number): TextLabel
	local l = Instance.new("TextLabel")
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Position = UDim2.fromScale(0.5, y)
	l.Size = UDim2.fromScale(0.84, 0.085)
	l.BackgroundColor3 = Color3.fromRGB(16, 19, 23)
	l.BackgroundTransparency = 0.15
	l.TextColor3 = Color3.fromRGB(236, 238, 241)
	l.Font = Enum.Font.GothamBold
	l.TextWrapped = true
	l.TextScaled = true
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize = 19
	cap.MinTextSize = 12
	cap.Parent = l
	l.Text = ""
	l.Parent = gui
	return l
end
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["ui/hud"]
end
function S:Start()
	local gui = screen("Status")
	local bar = label(gui, 0.01)
	local objective = label(gui, 0.1)
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	while gui.Parent do
		local character = player.Character
		local h = character and character:FindFirstChildOfClass("Humanoid")
		bar.Text = S.rules.line({
			HP = h and h.Health,
			Stamina = player:GetAttribute("Stamina"),
			Battery = player:GetAttribute("Battery"),
			Coins = player:GetAttribute("Coins"),
		})
		local round = root:GetAttribute("RoundNumber")
		if round then
			local phase = tostring(root:GetAttribute("RoundState"))
			local title = if root:GetAttribute("RoundPaused")
				then "Waiting for team"
				elseif phase == "Won" then "Victory"
				elseif phase == "Lost" then "Time up"
				elseif phase == "Reward" then "+1 team star"
				elseif phase == "Intermission" then "Next round"
				elseif phase == "Intro" then "Get ready"
				else "Playing"
			bar.Text = "Round "
				.. tostring(round)
				.. "   |   "
				.. title
				.. "   "
				.. tostring(root:GetAttribute("RoundTimeLeft"))
				.. "s   |   Stars "
				.. tostring(root:GetAttribute("TeamStars"))
		end
		bar.Visible = bar.Text ~= ""
		-- A personal goal wins over the goal of the whole server.
		local own = player:GetAttribute("Objective")
		local source: Instance = if type(own) == "string" and own ~= "" then player else root
		local hint = tostring(source:GetAttribute("Hint") or "")
		objective.Text = tostring(source:GetAttribute("Objective") or "") .. (if hint == "" then "" else "\n" .. hint)
		objective.Visible = objective.Text ~= ""
		task.wait(S.cfg.refresh)
	end
end
return S
