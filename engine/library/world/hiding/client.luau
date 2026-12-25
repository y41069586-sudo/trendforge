--!strict
-- The view out of a hiding place: a narrow gap between dark boards, and a camera
-- that breathes a little and lets you look around.
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local S = {} :: any
local gui: ScreenGui?
local home: any = nil
local since = 0

local function boards(): ScreenGui
	local g = Instance.new("ScreenGui")
	g.Name = "Hiding"
	g.ResetOnSpawn = false
	g.IgnoreGuiInset = true
	g.DisplayOrder = 2
	g.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	g.Enabled = false
	local function board(name: string, size: UDim2, at: UDim2)
		local f = Instance.new("Frame")
		f.Name = name
		f.Size, f.Position = size, at
		f.BackgroundColor3 = Color3.fromRGB(7, 6, 6)
		f.BorderSizePixel = 0
		f.Parent = g
	end
	board("Top", UDim2.fromScale(1, 0.2), UDim2.fromScale(0, 0))
	board("Bottom", UDim2.fromScale(1, 0.2), UDim2.fromScale(0, 0.8))
	board("Left", UDim2.fromScale(0.11, 1), UDim2.fromScale(0, 0))
	board("Right", UDim2.fromScale(0.11, 1), UDim2.fromScale(0.89, 0))
	for i = 1, 3 do
		board("Slat" .. i, UDim2.fromScale(1, 0.022), UDim2.fromScale(0, 0.2 + i * 0.15))
	end
	g.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	return g
end
function S:Init(_cfg: any, ctx: any)
	ctx.systems["core/net"].Message:Connect(function(topic: any, pose: any)
		if topic ~= "hiding" then
			return
		end
		local camera = workspace.CurrentCamera
		gui = gui or boards()
		local g = gui :: ScreenGui
		g.Enabled = if pose then true else false
		home = if pose then pose else nil
		since = os.clock()
		-- A scene keeps the camera until it is over, S:Start takes it afterwards.
		if camera and not Players.LocalPlayer:GetAttribute("Watching") then
			camera.CameraType = if pose then Enum.CameraType.Scriptable else Enum.CameraType.Custom
			if pose then
				camera.CFrame = pose
			end
		end
	end)
end
function S:Start()
	RunService.RenderStepped:Connect(function()
		local camera = workspace.CurrentCamera
		if not camera or Players.LocalPlayer:GetAttribute("Watching") then
			return
		end
		if gui and gui.Enabled ~= (home ~= nil) then
			gui.Enabled = home ~= nil
		end
		if not home then
			return
		end
		if camera.CameraType ~= Enum.CameraType.Scriptable then
			camera.CameraType = Enum.CameraType.Scriptable
		end
		local t = os.clock() - since
		local still = GuiService.ReducedMotionEnabled
		local breath = if still then 0 else math.sin(t * 1.7) * 0.03
		local look = if still then 0 else math.sin(t * 0.55) * 9
		camera.CFrame = home * CFrame.new(0, breath, 0) * CFrame.Angles(0, math.rad(look), 0)
	end)
end
return S
