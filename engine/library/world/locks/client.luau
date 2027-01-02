--!strict
-- Gates that stand open for one player and shut for another. The bars of an area
-- are parts named Lock..., the attribute Open_<area> of the player lifts them.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local seen: { [string]: boolean } = {}
function S:Watch(area: string)
	if seen[area] then
		return
	end
	seen[area] = true
	task.spawn(function()
		local room = workspace:WaitForChild("Map"):WaitForChild(area)
		local function update()
			local open = player:GetAttribute("Open_" .. area) == true
			for _, part in room:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Lock") then
					part.CanCollide = not open and part.Name:match("^LockBar") ~= nil
					part.Transparency = if open then 1 else 0
					local gui = part:FindFirstChildOfClass("SurfaceGui")
					if gui then
						gui.Enabled = not open
					end
				end
			end
		end
		player:GetAttributeChangedSignal("Open_" .. area):Connect(update)
		update()
	end)
end
return S
