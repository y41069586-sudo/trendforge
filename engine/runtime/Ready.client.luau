--!strict
local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
if not root:GetAttribute("EntryOpen") then
	local player = game:GetService("Players").LocalPlayer
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "TeamStart"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local text = Instance.new("TextLabel")
	text.Position = UDim2.fromScale(0.12, 0.06)
	text.Size = UDim2.fromScale(0.76, 0.11)
	text.BackgroundColor3 = Color3.fromRGB(17, 26, 38)
	text.TextColor3 = Color3.fromRGB(228, 255, 248)
	text.TextWrapped = true
	text.TextScaled = true
	text.Font = Enum.Font.GothamBold
	local limit = Instance.new("UITextSizeConstraint")
	limit.MaxTextSize = 21
	limit.Parent = text
	text.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	while not root:GetAttribute("EntryOpen") do
		local hint = if player:GetAttribute("EntryReady")
			then "You are ready. Stay near spawn or interact again to cancel."
			else "Use the Ready prompt at spawn to begin."
		text.Text = tostring(root:GetAttribute("EntryStatus") or "Waiting for team") .. "\n" .. hint
		task.wait(0.2)
	end
	gui:Destroy()
end
local Boot = require(root:WaitForChild("Boot") :: ModuleScript) :: any
Boot.run("client", assert(script.Parent, "Missing runtime parent"):WaitForChild("Systems"))
