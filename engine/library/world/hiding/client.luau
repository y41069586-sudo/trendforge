--!strict
-- The view out of a hiding place: a gap between dark boards one looks around
-- through, and a breath one holds while something stands before it.
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local S = {} :: any
local ui: any = nil
local home: any = nil
local since = 0
local yaw, pitch = 0, 0
local near, holding = false, false
-- Until when a line is shown, and how bright the edge of the gap is.
local line, glow, beat = 0, 0, 0
local hunter = "Somebody"

-- What one hears of oneself sits right at the ear.
local function own(sound: any)
	local camera = workspace.CurrentCamera
	if camera then
		S.feel:Press(camera.CFrame.Position, sound)
	end
end
local function hold(on: boolean)
	if holding == on or (on and not home) then
		return
	end
	holding = on
	S.net:Request("hold-breath", { on = on })
	if on and near then
		line = 0
	end
	if on then
		own({ kind = "soft", pitch = 1.5, volume = 0.35 })
	end
end
local function boards(): any
	local g = Instance.new("ScreenGui")
	g.Name = "Hiding"
	g.ResetOnSpawn = false
	g.IgnoreGuiInset = true
	g.DisplayOrder = 2
	g.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	g.Enabled = false
	local edges = {}
	local function board(name: string, size: UDim2, at: UDim2)
		local f = Instance.new("Frame")
		f.Name = name
		f.Size, f.Position = size, at
		f.BackgroundColor3 = Color3.fromRGB(7, 6, 6)
		f.BorderSizePixel = 0
		f.Parent = g
		table.insert(edges, f)
	end
	-- Wide enough to see who comes, dark enough to know where one is.
	board("Top", UDim2.fromScale(1, 0.09), UDim2.fromScale(0, 0))
	board("Bottom", UDim2.fromScale(1, 0.12), UDim2.fromScale(0, 0.88))
	board("Left", UDim2.fromScale(0.05, 1), UDim2.fromScale(0, 0))
	board("Right", UDim2.fromScale(0.05, 1), UDim2.fromScale(0.95, 0))
	board("Slat1", UDim2.fromScale(1, 0.014), UDim2.fromScale(0, 0.3))
	board("Slat2", UDim2.fromScale(1, 0.014), UDim2.fromScale(0, 0.68))
	local button = Instance.new("TextButton")
	button.Name = "HoldBreath"
	button.AnchorPoint = Vector2.new(0.5, 1)
	button.Position = UDim2.new(0.5, 0, 1, -14)
	button.Size = UDim2.fromOffset(250, 56)
	button.TextSize = 20
	button.Text = S.style:Words(if UserInputService.KeyboardEnabled then "Hold your breath [Space]" else "Hold your breath")
	S.style:Button(button, true)
	button:SetAttribute("Act", "none")
	button.Visible = false
	button.Parent = g
	local rail = Instance.new("Frame")
	rail.Name = "Air"
	rail.AnchorPoint = Vector2.new(0.5, 1)
	rail.Position = UDim2.new(0.5, 0, 1, -78)
	rail.Size = UDim2.fromOffset(250, 8)
	rail.BackgroundColor3 = Color3.fromRGB(24, 22, 22)
	rail.BorderSizePixel = 0
	rail.Visible = false
	rail.Parent = g
	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BorderSizePixel = 0
	fill.Parent = rail
	local words = Instance.new("TextLabel")
	words.Name = "Words"
	words.AnchorPoint = Vector2.new(0.5, 1)
	words.Position = UDim2.new(0.5, 0, 1, -94)
	words.Size = UDim2.new(0.8, 0, 0, 30)
	words.BackgroundTransparency = 1
	words.TextSize = 22
	words.Text = ""
	S.style:Loose(words, "body")
	words.Parent = g
	-- One finger on the button holds it, every end of a touch lets go.
	button.InputBegan:Connect(function(input: InputObject)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
			hold(true)
			input.Changed:Connect(function()
				if input.UserInputState == Enum.UserInputState.End then
					hold(false)
				end
			end)
		end
	end)
	g.Parent = player:WaitForChild("PlayerGui")
	return { gui = g, button = button, rail = rail, fill = fill, words = words, edges = edges }
end
local function say(text: string, seconds: number)
	if ui then
		ui.words.Text = S.style:Words(text)
		line = os.clock() + seconds
	end
end
local function enter(pose: any)
	local camera = workspace.CurrentCamera
	ui = ui or boards()
	ui.gui.Enabled = if pose then true else false
	home = if pose then pose else nil
	since = os.clock()
	yaw, pitch, near, glow = 0, 0, false, 0
	holding = false
	ui.words.Text = ""
	if pose then
		-- Space climbs out of nothing here, it is the breath.
		ContextActionService:BindActionAtPriority("HoldBreath", function(_, state)
			hold(state == Enum.UserInputState.Begin)
			return Enum.ContextActionResult.Sink
		end, false, 3000, Enum.KeyCode.Space, Enum.KeyCode.ButtonA)
	else
		ContextActionService:UnbindAction("HoldBreath")
	end
	-- A scene keeps the camera until it is over, S:Start takes it afterwards.
	if camera and not player:GetAttribute("Watching") then
		camera.CameraType = if pose then Enum.CameraType.Scriptable else Enum.CameraType.Custom
		if pose then
			camera.CFrame = pose
		end
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.net.Message:Connect(function(topic: any, data: any)
		if topic == "hiding" then
			enter(data)
		elseif topic == "hiding-near" and home then
			near = data.near == true
			hunter = tostring(data.who)
			if near then
				say(`{hunter} listens. Hold your breath`, 60)
			elseif not data.first then
				-- The best moment in there: one may come out.
				glow = 1
				say(`{data.who} is gone. You can climb out`, 5)
				own({ kind = "soft", pitch = 0.8, volume = 0.5 })
			end
		elseif topic == "hiding-breath" and home then
			if data == "gasp" then
				holding = false
				own({ kind = "soft", pitch = 0.6, volume = 0.9 })
			elseif data == "heard" then
				say(`{hunter} heard you breathe. Hold it now`, 60)
			end
		end
	end)
end
-- A mouse, a finger or a stick turns the head, as far as a neck goes in there.
local function turn(x: number, y: number)
	yaw = math.clamp(yaw - x, -58, 58)
	pitch = math.clamp(pitch - y, -20, 24)
end
local function frame(dt: number)
	local camera = workspace.CurrentCamera
	if not camera or player:GetAttribute("Watching") then
		return
	end
	if ui and ui.gui.Enabled ~= (home ~= nil) then
		ui.gui.Enabled = home ~= nil
	end
	if not home then
		return
	end
	if camera.CameraType ~= Enum.CameraType.Scriptable then
		camera.CameraType = Enum.CameraType.Scriptable
	end
	local now = os.clock()
	local t = now - since
	local still = GuiService.ReducedMotionEnabled or holding
	local breath = if still then 0 else math.sin(t * 1.7) * 0.03
	-- Whoever does not look around by themselves still sees both sides.
	local look = if still or yaw ~= 0 then 0 else math.sin(t * 0.55) * 9
	camera.CFrame = home * CFrame.new(0, breath, 0) * CFrame.Angles(0, math.rad(look + yaw), 0) * CFrame.Angles(math.rad(pitch), 0, 0)
	local air = player:GetAttribute("Breath") :: number?
	ui.button.Visible = near
	-- A bar that is always full teaches nothing: it stands there while it empties
	-- or fills again.
	ui.rail.Visible = air ~= nil and (holding or air < 1)
	if near and not holding then
		-- What saves them now beats like the heart does.
		ui.button.Size = UDim2.fromOffset(250 + 10 * math.max(0, math.sin(now * 6.6)), 56)
	else
		ui.button.Size = UDim2.fromOffset(250, 56)
	end
	if air then
		ui.fill.Size = UDim2.fromScale(air, 1)
		ui.fill.BackgroundColor3 = Color3.fromRGB(206, 214, 210):Lerp(Color3.fromRGB(196, 52, 40), 1 - air)
	end
	-- The own heart is the clock of how long one can hold it.
	if near and now > beat then
		beat = now + (if holding then 0.55 + (air or 1) * 0.45 else 0.95)
		own({ kind = "soft", body = "thud", pitch = 0.5, volume = if holding then 0.8 else 0.45 })
	end
	glow = math.max(0, glow - dt * 0.5)
	for _, edge in ui.edges do
		edge.BackgroundColor3 = Color3.fromRGB(7, 6, 6):Lerp(Color3.fromRGB(74, 62, 46), glow)
	end
	if now > line and ui.words.Text ~= "" then
		ui.words.Text = ""
	end
end
function S:Start()
	RunService.RenderStepped:Connect(frame)
	UserInputService.InputChanged:Connect(function(input: InputObject, processed: boolean)
		if not home or processed then
			return
		end
		if input.UserInputType == Enum.UserInputType.MouseMovement then
			local size = (workspace.CurrentCamera :: Camera).ViewportSize
			-- Where the mouse is on the screen is where one looks.
			yaw = math.clamp((0.5 - input.Position.X / size.X) * 116, -58, 58)
			pitch = math.clamp((0.5 - input.Position.Y / size.Y) * 40, -20, 24)
		elseif input.UserInputType == Enum.UserInputType.Touch then
			turn(input.Delta.X * 0.22, input.Delta.Y * 0.16)
		elseif input.KeyCode == Enum.KeyCode.Thumbstick2 then
			turn(input.Position.X * 2.4, -input.Position.Y * 1.6)
		end
	end)
end
return S
