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
local selection = game:GetService("GuiService")
local panel: ScreenGui?
function S:Close()
	if panel then
		panel:Destroy()
		panel = nil
	end
end
function S:Show(title: string, labels: { string }, choose: (number) -> (), page: number?)
	S:Close()
	local gui = screen("Options")
	panel = gui
	gui.DisplayOrder = 20
	label(gui, 0.18).Text = title
	local indices, following = S.rules.page(#labels, S.size, page or 1)
	local row = 0
	local function add(text: string, fn: () -> ())
		local button = Instance.new("TextButton")
		button.Position = UDim2.fromScale(0.18, 0.28 + row * 0.11)
		button.Size = UDim2.fromScale(0.64, 0.10)
		button.BackgroundColor3 = Color3.fromRGB(166, 255, 77)
		button.TextColor3 = Color3.fromRGB(10, 11, 13)
		button.Font = Enum.Font.GothamBold
		button.TextSize = 16
		button.TextWrapped = true
		button.Text = text
		button.Activated:Connect(function()
			S:Close()
			fn()
		end)
		button.Selectable = true
		button.Parent = gui
		if row == 0 then
			selection.SelectedObject = button
		end
		row += 1
	end
	for _, i in indices do
		add(labels[i], function()
			choose(i)
		end)
	end
	if #labels > S.size then
		add("More", function()
			S:Show(title, labels, choose, following)
		end)
	end
	add("Close", function()
		selection.SelectedObject = nil
	end)
end
function S:Home()
	local shop = S.systems["economy/shop"]
	local options = { "Play", "Toggle HUD" }
	if shop then
		table.insert(options, "Shop")
	end
	S:Show(S.title, options, function(i)
		if i == 1 then
			S.Started:Fire()
		elseif i == 2 then
			local hud = player:WaitForChild("PlayerGui"):FindFirstChild("Status")
			if hud and hud:IsA("ScreenGui") then
				hud.Enabled = not hud.Enabled
			end
		elseif shop then
			shop:Open()
		end
	end)
end
-- Full-screen title card shown on join. Play fires Started and clears the
-- local attribute RisebrickTitle, which camera/sequence waits for before a
-- join cutscene, so the intro never runs behind the title card.
function S:Title()
	local TweenService = game:GetService("TweenService")
	local gui = screen("Title")
	gui.DisplayOrder = 30
	gui.IgnoreGuiInset = true
	gui.ScreenInsets = Enum.ScreenInsets.None
	player:SetAttribute("RisebrickTitle", true)
	local shade = Instance.new("Frame")
	shade.Size = UDim2.fromScale(1, 1)
	shade.BackgroundColor3 = Color3.fromRGB(7, 9, 11)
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
	local function text(value: string, size: number, font: Enum.Font, color: Color3, order: number, height: number)
		local l = Instance.new("TextLabel")
		l.BackgroundTransparency = 1
		l.Size = UDim2.new(1, 0, 0, height)
		l.Font = font
		l.Text = value
		l.TextColor3 = color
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
	local title = text(S.title, 72, Enum.Font.GothamBlack, Color3.fromRGB(245, 247, 250), 1, 90)
	local stroke = Instance.new("UIStroke")
	stroke.Thickness = 3
	stroke.Color = Color3.fromRGB(10, 12, 14)
	stroke.Parent = title
	text(S.pitch, 20, Enum.Font.GothamMedium, Color3.fromRGB(200, 205, 212), 2, 52)
	local play = Instance.new("TextButton")
	play.Size = UDim2.fromOffset(240, 64)
	play.BackgroundColor3 = Color3.fromRGB(166, 255, 77)
	play.AutoButtonColor = true
	play.Font = Enum.Font.GothamBlack
	play.Text = "PLAY"
	play.TextSize = 28
	play.TextColor3 = Color3.fromRGB(10, 11, 13)
	play.LayoutOrder = 3
	play.Selectable = true
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 10)
	corner.Parent = play
	local edge = Instance.new("UIStroke")
	edge.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	edge.Thickness = 3
	edge.Color = Color3.fromRGB(63, 125, 18)
	edge.Parent = play
	play.Parent = column
	selection.SelectedObject = play
	local done = false
	play.Activated:Connect(function()
		if done then
			return
		end
		done = true
		selection.SelectedObject = nil
		local info = TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
		TweenService:Create(shade, info, { BackgroundTransparency = 1 }):Play()
		for _, child in column:GetDescendants() do
			if child:IsA("TextLabel") or child:IsA("TextButton") then
				TweenService:Create(child, info, { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
			elseif child:IsA("UIStroke") then
				TweenService:Create(child, info, { Transparency = 1 }):Play()
			end
		end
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
	S.size = cfg.pageSize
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
