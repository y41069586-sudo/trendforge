--!strict
local TweenService = game:GetService("TweenService")
local selection = game:GetService("GuiService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local function screen(name: string): ScreenGui
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = name
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Parent = player:WaitForChild("PlayerGui")
	return gui
end
local function capped(node: Instance, max: number)
	local cap = Instance.new("UITextSizeConstraint")
	cap.MaxTextSize = max
	cap.MinTextSize = 12
	cap.Parent = node
end
local panel: ScreenGui?
function S:Close()
	if panel then
		panel:Destroy()
		panel = nil
	end
end
-- One window with a title and a page of choices.
function S:Show(title: string, labels: { string }, choose: (number) -> (), page: number?)
	S:Close()
	local style = S.style
	local gui = screen("Options")
	panel = gui
	gui.DisplayOrder = 20
	local indices, following = S.rules.page(#labels, S.size, page or 1)
	local count = #indices + (if #labels > S.size then 2 else 1)
	local frame = Instance.new("Frame")
	frame.Name = "Window"
	frame.AnchorPoint = Vector2.new(0.5, 0.5)
	frame.Position = UDim2.fromScale(0.5, 0.52)
	frame.Size = UDim2.new(0.8, 0, 0, 66 + count * 48)
	style:Panel(frame, "main")
	local limit = Instance.new("UISizeConstraint")
	limit.MaxSize = Vector2.new(520, 420)
	limit.Parent = frame
	local head = Instance.new("TextLabel")
	head.Name = "Title"
	head.Size = UDim2.new(1, -28, 0, 44)
	head.Position = UDim2.fromOffset(14, 8)
	head.BackgroundTransparency = 1
	head.TextWrapped = true
	head.TextScaled = true
	head.Text = title
	style:Text(head, if #title < 40 then "title" else "body")
	capped(head, 22)
	head.Parent = frame
	local row = 0
	local function add(text: string, main: boolean, fn: () -> ())
		local button = Instance.new("TextButton")
		button.Name = "Choice" .. row
		button.Position = UDim2.fromOffset(14, 58 + row * 48)
		button.Size = UDim2.new(1, -28, 0, 42)
		button.TextScaled = true
		button.TextWrapped = true
		button.Text = text
		style:Button(button, main)
		capped(button, 17)
		button.Modal = true
		button.Activated:Connect(function()
			S:Close()
			fn()
		end)
		button.Selectable = true
		button.Parent = frame
		if row == 0 then
			selection.SelectedObject = button
		end
		row += 1
	end
	for _, i in indices do
		add(labels[i], true, function()
			choose(i)
		end)
	end
	if #labels > S.size then
		add("More", false, function()
			S:Show(title, labels, choose, following)
		end)
	end
	add("Close", false, function()
		selection.SelectedObject = nil
	end)
	frame.Parent = gui
	style:Pop(frame, 0.94)
end
function S:Home()
	local dock = S.systems["ui/dock"]
	local windows: { any } = if dock then dock.windows else {}
	local options = { "Play", "Toggle HUD" }
	for _, w in windows do
		table.insert(options, w.label)
	end
	S:Show(S.title, options, function(i: number)
		if i == 1 then
			S.Started:Fire()
		elseif i == 2 then
			local hud = player:WaitForChild("PlayerGui"):FindFirstChild("Status")
			if hud and hud:IsA("ScreenGui") then
				hud.Enabled = not hud.Enabled
			end
		elseif windows[i - 2] then
			windows[i - 2]:Open()
		end
	end)
end
-- Counters and buttons of the game wait until somebody is in it.
local put: { [ScreenGui]: boolean } = {}
local waiting: RBXScriptConnection? = nil
local walk: { any }? = nil
function S:Alone(own: ScreenGui?)
	-- Nobody walks off blindly behind the picture.
	if own and not walk then
		walk = { player.DevComputerMovementMode, player.DevTouchMovementMode }
		player.DevComputerMovementMode = Enum.DevComputerMovementMode.Scriptable
		player.DevTouchMovementMode = Enum.DevTouchMovementMode.Scriptable
	elseif not own and walk then
		player.DevComputerMovementMode, player.DevTouchMovementMode = walk[1], walk[2]
		walk = nil
	end
	-- Neither the stick of the phone nor a button in the world lies over the picture.
	selection.TouchControlsEnabled = own == nil
	game:GetService("ProximityPromptService").Enabled = own == nil
	if own then
		local home = player:WaitForChild("PlayerGui")
		local function hide(node: Instance)
			if node:IsA("ScreenGui") and node ~= own and not node:GetAttribute("InScenes") and node.Enabled then
				put[node] = true
				node.Enabled = false
			end
		end
		for _, node in home:GetChildren() do
			hide(node)
		end
		waiting = home.ChildAdded:Connect(hide)
	else
		if waiting then
			waiting:Disconnect()
			waiting = nil
		end
		for node in put do
			node.Enabled = true
		end
		table.clear(put)
	end
end
-- The first picture of a game that has one of its own.
function S:Front(gui: ScreenGui)
	local group = Instance.new("CanvasGroup")
	group.Name = "Front"
	group.Size = UDim2.fromScale(1, 1)
	group.BackgroundTransparency = 1
	group.Parent = gui
	local pic = S.stage:Draw(group, S.scene, S.moves, {
		title = if S.name ~= "" then S.name else S.title,
		text = if S.about ~= "" then S.about else S.pitch,
		tip = "",
	})
	local play = pic.play :: TextButton
	selection.SelectedObject = play
	local begin, left = os.clock(), nil :: number?
	local tie: RBXScriptConnection? = nil
	tie = game:GetService("RunService").RenderStepped:Connect(function()
		local t = os.clock() - begin
		-- It builds up in under two seconds and then goes on moving.
		pic.Set(math.min(1, t / 1.6), t)
		if left then
			group.GroupTransparency = math.clamp((os.clock() - left) / 0.45, 0, 1)
			if group.GroupTransparency >= 1 and tie then
				tie:Disconnect()
				gui:Destroy()
			end
		end
	end)
	play.Activated:Connect(function()
		if not left then
			left = os.clock()
			selection.SelectedObject = nil
			S:Alone(nil)
			player:SetAttribute("RisebrickTitle", false)
			S.Started:Fire()
		end
	end)
end
-- Full-screen title card shown on join. Play fires Started and clears the
-- local attribute RisebrickTitle, which camera/sequence waits for before a
-- join cutscene, so the intro never runs behind the title card.
function S:Title()
	local style = S.style
	local gui = screen("Title")
	gui.DisplayOrder = 30
	gui.IgnoreGuiInset = true
	gui.ScreenInsets = Enum.ScreenInsets.None
	player:SetAttribute("RisebrickTitle", true)
	S:Alone(gui)
	if #S.scene > 0 then
		S:Front(gui)
		return
	end
	local shade = Instance.new("Frame")
	shade.Size = UDim2.fromScale(1, 1)
	shade.BackgroundColor3 = style.colors.panel:Lerp(Color3.new(), 0.45)
	shade.BackgroundTransparency = 0.25
	shade.BorderSizePixel = 0
	shade.Parent = gui
	local fade = Instance.new("UIGradient")
	fade.Rotation = 90
	fade.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.6),
		NumberSequenceKeypoint.new(0.55, 0.15),
		NumberSequenceKeypoint.new(1, 0),
	})
	fade.Parent = shade
	local column = Instance.new("Frame")
	column.AnchorPoint = Vector2.new(0.5, 0.5)
	column.Position = UDim2.fromScale(0.5, 0.56)
	column.Size = UDim2.fromScale(0.86, 0.5)
	column.BackgroundTransparency = 1
	column.Parent = gui
	local list = Instance.new("UIListLayout")
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.Padding = UDim.new(0, 14)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = column
	local function text(value: string, size: number, role: string, order: number, height: number)
		local l = Instance.new("TextLabel")
		l.BackgroundTransparency = 1
		l.Size = UDim2.new(1, 0, 0, height)
		l.Text = value
		style:Loose(l, role)
		l.TextScaled = true
		l.TextWrapped = true
		l.LayoutOrder = order
		local cap = Instance.new("UITextSizeConstraint")
		cap.MaxTextSize = size
		cap.MinTextSize = 12
		cap.Parent = l
		l.Parent = column
		return l
	end
	local title = text(style:Words(S.title), if style.presence == "quiet" then 52 else 72, "title", 1, 90)
	text(S.pitch, 20, "body", 2, 52)
	local play = Instance.new("TextButton")
	play.Size = UDim2.fromOffset(240, 64)
	play.AutoButtonColor = true
	play.Text = "PLAY"
	play.TextSize = 28
	play.LayoutOrder = 3
	play.Modal = true
	play.Selectable = true
	-- A bare title card has a bare button, all others invite with the main colour.
	style:Button(play, style.cfg.solid >= 0.5)
	play.Parent = column
	selection.SelectedObject = play
	style:Fade(column, true, if style.presence == "quiet" then 1.6 else 0.35)
	style:Pop(title, 1.12)
	local done = false
	play.Activated:Connect(function()
		if done then
			return
		end
		done = true
		selection.SelectedObject = nil
		S:Alone(nil)
		local info = TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
		TweenService:Create(shade, info, { BackgroundTransparency = 1 }):Play()
		style:Fade(column, false, 0.45)
		task.delay(0.5, function()
			gui:Destroy()
		end)
		player:SetAttribute("RisebrickTitle", false)
		S.Started:Fire()
	end)
end
function S:Init(cfg: any, ctx: any)
	S.title = ctx.meta.title
	S.pitch = ctx.meta.pitch or ""
	S.startScreen = cfg.startScreen ~= false
	S.Started = ctx.shared["core/signal"].new()
	S.systems = ctx.systems
	S.rules = ctx.shared["ui/menu"]
	S.style = ctx.systems["ui/style"]
	S.size = cfg.pageSize
	S.name, S.about = cfg.name or "", cfg.about or ""
	S.scene, S.moves, S.stage = cfg.scene or {}, cfg.moves or {}, ctx.systems["ui/stage"]
end
function S:Start()
	local dialogue = S.systems["npc/dialogue"]
	if dialogue then
		dialogue.Line:Connect(function(text, choices)
			if text == "" then
				S:Close()
			else
				S:Show(text, choices, function(i)
					dialogue:Choose(i)
				end)
			end
		end)
	end
	local actions = game:GetService("ContextActionService")
	actions:BindAction("RiseMenu", function(_, state)
		if state == Enum.UserInputState.Begin then
			if panel then
				S:Close()
			else
				S:Home()
			end
		end
		return Enum.ContextActionResult.Sink
	end, true, Enum.KeyCode.M, Enum.KeyCode.ButtonSelect)
	actions:SetTitle("RiseMenu", "Menu")
	if S.startScreen then
		S:Title()
	end
end
return S
