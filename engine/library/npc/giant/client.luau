--!strict
-- The body that comes after this player, how far behind it is, and the landing
-- of its leaps. Everybody only sees their own.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local player = Players.LocalPlayer
local S = {} :: any
local body: any = nil
local ui: any = {}
local gone = 0
local function who(): any
	return S.cfg.cast[(player:GetAttribute("GiantForm") :: number?) or 1]
end

local function chip()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Behind"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 6
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui:SetAttribute("Under", true)
	local panel = Instance.new("Frame")
	panel.Name = "Gap"
	panel.AnchorPoint = Vector2.new(0.5, 1)
	panel.Position = UDim2.new(0.5, 0, 1, -14)
	panel.Size = UDim2.fromOffset(150, 46)
	panel.Visible = false
	S.style:Panel(panel)
	panel.Parent = gui
	local label = Instance.new("TextLabel")
	label.Name = "Studs"
	label.Position = UDim2.fromOffset(50, 0)
	label.Size = UDim2.new(1, -58, 1, 0)
	label.BackgroundTransparency = 1
	label.TextXAlignment = Enum.TextXAlignment.Left
	label.Text = ""
	S.style:Text(label, "title")
	label.TextSize = 20
	label.Parent = panel
	local picture: Instance? = nil
	local function show()
		if picture then
			picture:Destroy()
		end
		picture = S.models:Picture(panel, who().model, UDim2.fromOffset(38, 38), UDim2.fromOffset(6, 4))
	end
	show()
	player:GetAttributeChangedSignal("GiantForm"):Connect(function()
		show()
		-- The next one comes, the old body is gone for good.
		if body then
			body.model:Destroy()
			body = nil
		end
	end)
	gui.Parent = player:WaitForChild("PlayerGui")
	ui = { panel = panel, label = label }
end
local function draw(now: number, step: number)
	local at = player:GetAttribute("GiantAt") :: Vector3?
	local state = player:GetAttribute("GiantState") :: string?
	local gap = player:GetAttribute("GiantGap") :: number?
	local root = player.Character and player.Character.PrimaryPart
	ui.panel.Visible = gap ~= nil
	if gap then
		ui.label.Text = `{gap} m`
	end
	if not at or not root then
		if body then
			gone += step
			S.body:Hide(body, true)
			if gone > 4 then
				body.model:Destroy()
				body = nil
			end
		end
		return
	end
	if not body then
		body = S.body:Make(who(), at, true)
	elseif gone > 0 then
		S.body:Hide(body, false)
		body.at = at
	end
	gone = 0
	if (at - body.at).Magnitude > 60 then
		body.at = at
	end
	local pose = if state == "run" then "walk" else state
	if pose ~= body.state then
		body.state, body.since = pose, now
	end
	local high = body.at.Y
	local moved = S.body:Move(body, at, step, 14)
	S.body:Turn(body, if moved.Magnitude > 0.05 then moved else root.Position - body.at, step)
	S.body:Draw(body, now)
	S.body:Veil(body, who().size)
	local far = (root.Position - body.at).Magnitude
	-- Falling and then lying still is a landing, and those are heard and felt.
	local falls = body.at.Y < high - 0.05
	if body.falls and not falls and far < 70 then
		S.feel:Note(-20, 0.7 * (1 - far / 70))
		if far < 26 then
			S.feel:Widen(3 * (1 - far / 26))
		end
	end
	body.falls = falls
	if state ~= "strike" then
		local human = (player.Character :: Model):FindFirstChildOfClass("Humanoid")
		S.dread:Near(body.at, S.rules.dread(gap or far, (if human then human.WalkSpeed else 16) * S.cfg.pace), state == "run")
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/giant"]
	S.body = ctx.systems["npc/body"]
	S.models = ctx.systems["world/models"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.dread = ctx.systems["fx/dread"]
end
function S:Start()
	chip()
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 1 / 40 then
			return
		end
		draw(os.clock(), passed)
		passed = 0
	end)
end
return S
