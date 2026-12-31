--!strict
-- The floor answers: whoever makes a tremor feels it before anything comes.
local S = {} :: any
function S:Init(_cfg: any, _ctx: any)
	S.me = game:GetService("Players").LocalPlayer
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Tremor"
	gui.ResetOnSpawn = false
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromOffset(300, 64)
	label.Position = UDim2.new(0.5, -150, 1, -84)
	label.BackgroundTransparency = 1
	label.TextColor3 = Color3.fromRGB(235, 226, 205)
	label.TextSize = 20
	label.TextWrapped = true
	label.Text = "Stand still. It feels steps."
	label.Parent = gui
	gui.Parent = S.me:WaitForChild("PlayerGui")
	local function show()
		local t = (S.me:GetAttribute("Tremor") :: number?) or 0
		label.Text = if t > 0 then "The metal carries your steps" else "Stand still. It feels steps."
	end
	S.me:GetAttributeChangedSignal("Tremor"):Connect(show)
end
return S
