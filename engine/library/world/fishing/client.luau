--!strict
-- The button at the water and the two bars of the fight.
local UserInputService = game:GetService("UserInputService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local slot: any = nil
local ui: { [string]: any } = {}
local down = false
S.Fights = false
local function press(on: boolean)
	if on == down then
		return
	end
	down = on
	S.net:Request("rod", { down = on })
end
local function bar(name: string, y: number, color: Color3): Frame
	local back = Instance.new("Frame")
	back.Name = name
	back.BorderSizePixel = 0
	back.BackgroundColor3 = S.style.colors.edge or Color3.new(0, 0, 0)
	back.BackgroundTransparency = 0.35
	back.Position, back.Size = UDim2.fromOffset(12, y), UDim2.new(1, -24, 0, 12)
	S.style:Round(back)
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.BorderSizePixel = 0
	fill.BackgroundColor3 = color
	fill.Size = UDim2.fromScale(0, 1)
	S.style:Round(fill)
	fill.Parent = back
	back.Parent = ui.panel
	return fill
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Fishing"
	gui.ResetOnSpawn = false
	gui.Enabled = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local panel = Instance.new("Frame")
	panel.Name = "Fight"
	panel.AnchorPoint = Vector2.new(0.5, 1)
	panel.Position = UDim2.new(0.5, 0, 1, -84)
	panel.Size = UDim2.fromOffset(290, 66)
	S.style:Panel(panel)
	panel.Parent = gui
	ui.gui, ui.panel = gui, panel
	ui.words = S.dock:Label(panel, "body", "", UDim2.new(1, -16, 0, 22), UDim2.fromOffset(8, 4), 17)
	ui.share = bar("Share", 30, S.style.colors.accent)
	ui.strain = bar("Strain", 47, Color3.fromRGB(232, 132, 58))
	gui.Parent = player:WaitForChild("PlayerGui")
end
local function now()
	local panel: Frame = ui.panel
	local state = player:GetAttribute("Fishing") :: string?
	local wanted = state ~= nil or player:GetAttribute("AtWater") ~= nil
	if wanted and not slot then
		slot = S.bar:Slot({ id = "Rod", name = S.cfg.cast, icon = "fish", order = 6, hold = true, use = press })
	elseif not wanted and slot then
		slot:Remove()
		slot = nil
	end
	if slot then
		slot:Light(state ~= nil)
	end
	ui.gui.Enabled = state == "bite" or state == "fight"
	S.Fights = state == "fight"
	ui.words.Text = if state == "bite" then S.cfg.hook else S.cfg.hold
	if state == "bite" then
		local share: Frame, strain: Frame = ui.share, ui.strain
		share.Size, strain.Size = UDim2.fromScale(0, 1), UDim2.fromScale(0, 1)
		S.style:Pop(panel, 0.12)
		if S.feel then
			S.feel:Cue("alert")
		end
	end
	if state == nil then
		down = false
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.bar = ctx.systems["ui/toolbar"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "fight" and d.on and ui.gui then
			ui.share.Size = UDim2.fromScale(math.clamp(d.share, 0, 1), 1)
			ui.strain.Size = UDim2.fromScale(math.clamp(d.strain, 0, 1), 1)
			ui.strain.BackgroundColor3 = if d.tears then Color3.fromRGB(225, 62, 52) else Color3.fromRGB(232, 132, 58)
		end
	end)
end
function S:Start()
	build()
	player:GetAttributeChangedSignal("Fishing"):Connect(now)
	player:GetAttributeChangedSignal("AtWater"):Connect(now)
	now()
	-- In the fight the mouse does the same as the button.
	UserInputService.InputBegan:Connect(function(input, taken)
		if not taken and player:GetAttribute("Fishing") and input.UserInputType == Enum.UserInputType.MouseButton1 then
			press(true)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 then
			press(false)
		end
	end)
end
return S
