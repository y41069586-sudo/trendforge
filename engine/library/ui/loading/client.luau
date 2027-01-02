--!strict
-- A loading screen in the look of the game: a figure in the dark or in the light,
-- the name of what comes, a line that fills and a tip.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TeleportService = game:GetService("TeleportService")
local GuiService = game:GetService("GuiService")
local player = Players.LocalPlayer
local S = {} :: any
local ui: any = {}
local shown = false
local since, long, done = 0, 4, nil :: number?
local count = 0

local function label(name: string, role: string, size: number, at: UDim2, anchor: Vector2, wide: number): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.AnchorPoint, l.Position = anchor, at
	l.Size = UDim2.new(wide, 0, 0, size * 1.3)
	l.BackgroundTransparency = 1
	l.TextWrapped = true
	l.Text = ""
	S.style:Loose(l, role)
	l.TextScaled = true
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize, cap.MinTextSize = size, 12
	cap.Parent = l
	l.Parent = ui.cover
	return l
end
-- What stands for the braces of a picture.
function S:Words_(card: any?): { [string]: string }
	local c = card or {}
	return { title = c.title or S.name, text = if c.text and c.text ~= "" then c.text else S.about, tip = S.rules.pick(S.cfg.tips, math.max(1, count)) or "" }
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Loading"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.DisplayOrder = 80
	gui.IgnoreGuiInset = true
	gui.ResetOnSpawn = false
	gui.Enabled = false
	gui:SetAttribute("InScenes", true)
	local cover = Instance.new("CanvasGroup")
	cover.Name = "Cover"
	cover.Size = UDim2.fromScale(1, 1)
	cover.BackgroundColor3 = S.back
	cover.BorderSizePixel = 0
	cover.GroupTransparency = 1
	cover.Parent = gui
	ui = { gui = gui, cover = cover }
	if #S.cfg.scene > 0 then
		cover.BackgroundColor3 = S.back
		ui.pic = S.stage:Draw(cover, S.cfg.scene, S.cfg.moves, S:Words_(nil))
		gui.Parent = player:WaitForChild("PlayerGui")
		return
	end
	-- Light falls from above and dies before the edges.
	local glow = Instance.new("Frame")
	glow.Name = "Glow"
	glow.Size = UDim2.fromScale(1, 1)
	glow.BackgroundColor3 = S.glow
	glow.BorderSizePixel = 0
	glow.Parent = cover
	local fall = Instance.new("UIGradient")
	fall.Rotation = 90
	fall.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.9),
		NumberSequenceKeypoint.new(0.45, 0.82),
		NumberSequenceKeypoint.new(1, 1),
	})
	fall.Parent = glow
	local view = Instance.new("Frame")
	view.Name = "Figure"
	view.AnchorPoint = Vector2.new(0.5, 1)
	view.Position = UDim2.fromScale(0.76, 1.02)
	view.Size = UDim2.fromScale(0.62, 0.98)
	view.BackgroundTransparency = 1
	view.Parent = cover
	ui.view = view
	ui.title = label("Title", "title", 54, UDim2.fromScale(0.07, 0.4), Vector2.new(0, 1), 0.52)
	ui.text = label("Text", "body", 22, UDim2.fromScale(0.07, 0.42), Vector2.new(0, 0), 0.46)
	ui.text.Size = UDim2.fromScale(0.46, 0.2)
	ui.text.TextYAlignment = Enum.TextYAlignment.Top
	ui.tip = label("Tip", "soft", 17, UDim2.fromScale(0.07, 0.9), Vector2.new(0, 1), 0.6)
	for _, l in { ui.title, ui.text, ui.tip } do
		l.TextXAlignment = Enum.TextXAlignment.Left
	end
	local rail = Instance.new("Frame")
	rail.Name = "Rail"
	rail.Position = UDim2.fromScale(0, 0.8)
	rail.Size = UDim2.new(1, 0, 0, 2)
	rail.BackgroundColor3 = S.style.colors.ink
	rail.BackgroundTransparency = 0.85
	rail.BorderSizePixel = 0
	rail.Parent = cover
	local line = Instance.new("Frame")
	line.Name = "Line"
	line.Size = UDim2.fromOffset(0, 3)
	line.BackgroundColor3 = S.line
	line.BorderSizePixel = 0
	line.Parent = rail
	-- The tip of the line: a needle for thread, a spark for a fuse, a dot for the rest.
	local tip = Instance.new("Frame")
	tip.Name = "Point"
	tip.AnchorPoint = Vector2.new(0, 0.5)
	tip.Position = UDim2.fromScale(1, 0.5)
	tip.Size = if S.cfg.point == "needle" then UDim2.fromOffset(46, 4) else UDim2.fromOffset(12, 12)
	tip.BackgroundColor3 = if S.cfg.point == "needle" then Color3.fromRGB(214, 218, 222) else S.line:Lerp(Color3.new(1, 1, 1), 0.5)
	tip.BorderSizePixel = 0
	tip.Rotation = if S.cfg.point == "needle" then -2 else 0
	local round = Instance.new("UICorner")
	round.CornerRadius = UDim.new(1, 0)
	round.Parent = tip
	tip.Parent = line
	ui.line = line
	gui.Parent = player:WaitForChild("PlayerGui")
end
function S:Show(card: any?)
	local c = card or {}
	count += 1
	if ui.pic then
		ui.pic.Say(S:Words_(c))
		since, long, done = os.clock(), c.seconds or S.cfg.seconds, nil
		shown = true
		ui.gui.Enabled = true
		GuiService.TouchControlsEnabled = false
		player:SetAttribute("Covered", true)
		return
	end
	for _, node in ui.view:GetChildren() do
		node:Destroy()
	end
	local model = c.model or S.cfg.figure
	if model ~= "" and S.models.book[model] then
		local view = S.models:Picture(ui.view, model, UDim2.fromScale(1, 1), UDim2.fromScale(0, 0))
		if S.cfg.shadow and view then
			-- Only the outline of it. What one does not see is worse.
			view.Ambient = Color3.fromRGB(26, 24, 26)
			view.LightColor = Color3.fromRGB(74, 66, 60)
			view.LightDirection = Vector3.new(0.9, -0.5, 0.6)
		end
	end
	ui.title.Text = S.style:Words(c.title or S.title)
	ui.text.Text = c.text or ""
	ui.tip.Text = S.rules.pick(S.cfg.tips, count) or ""
	ui.text.MaxVisibleGraphemes = 0
	since, long, done = os.clock(), c.seconds or 4, nil
	shown = true
	ui.gui.Enabled = true
	player:SetAttribute("Covered", true)
end
function S:Hide()
	if shown then
		shown = false
		done = os.clock()
	end
end
-- The next server shows the same picture, so a change of server looks like one.
function S:Keep()
	pcall(function()
		local copy = ui.gui:Clone()
		TeleportService:SetTeleportGui(copy)
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.title = ctx.meta.title
	S.name = if cfg.name ~= "" then cfg.name else S.title
	S.about = if cfg.about ~= "" then cfg.about else ctx.meta.pitch or ""
	S.rules = ctx.shared["ui/loading"]
	S.style = ctx.systems["ui/style"]
	S.models = ctx.systems["world/models"]
	S.stage = ctx.systems["ui/stage"]
	S.back, S.glow, S.line = Color3.fromHex(cfg.back), Color3.fromHex(cfg.glow), Color3.fromHex(cfg.line)
	build()
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "loading" then
			if data.on then
				S:Show(data)
			else
				S:Hide()
			end
		elseif topic == "loading-keep" then
			S:Keep()
		end
	end)
end
function S:Start()
	-- A picture of its own also stands there while the game itself comes in.
	if ui.pic and S.cfg.first > 0 and not shown then
		S:Show({ seconds = S.cfg.first })
		ui.cover.GroupTransparency = 0
		local mine = since
		task.spawn(function()
			local from = os.clock()
			while not game:IsLoaded() and os.clock() - from < 20 do
				task.wait(0.1)
			end
			task.wait(math.max(0, S.cfg.first - (os.clock() - from)))
			-- Somebody else may cover the screen by now.
			if since == mine then
				S:Hide()
			end
		end)
	end
	RunService.RenderStepped:Connect(function(dt)
		if not ui.gui.Enabled then
			return
		end
		local now = os.clock()
		local goal = if shown then 0 elseif done and now - done < 0.35 then 0 else 1
		local step = if GuiService.ReducedMotionEnabled then 1 else dt / 0.45
		local seen = ui.cover.GroupTransparency
		seen = if goal > seen then math.min(goal, seen + step) else math.max(goal, seen - step)
		ui.cover.GroupTransparency = seen
		local t = now - since
		local share = S.rules.share(t, long, if done then now - done else nil)
		if ui.pic then
			ui.pic.Set(share, t)
			if not shown and seen >= 1 then
				ui.gui.Enabled = false
				-- The first picture behind it keeps the stick away until somebody starts.
				GuiService.TouchControlsEnabled = player:GetAttribute("RisebrickTitle") ~= true
				player:SetAttribute("Covered", nil)
			end
			return
		end
		ui.line.Size = UDim2.new(share, 0, 0, 3)
		ui.text.MaxVisibleGraphemes = S.rules.typed(ui.text.Text, t - 0.3, 34)
		if S.cfg.shadow then
			-- It leans a little further into the picture the longer one looks.
			ui.view.Size = UDim2.fromScale(0.62 + math.min(0.06, t * 0.006), 0.98 + math.min(0.1, t * 0.01))
		end
		if not shown and seen >= 1 then
			ui.gui.Enabled = false
			player:SetAttribute("Covered", nil)
		end
	end)
end
return S
