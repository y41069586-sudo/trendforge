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
function S:Init(cfg: any, ctx: any)
	S.title = ctx.meta.title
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
end
return S
