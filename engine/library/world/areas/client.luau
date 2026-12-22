--!strict
-- Barriers open only for the player who paid. Character movement runs on this
-- client. The server checks the purchase again before it hands out anything.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.world = ctx.world
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, r in (if S.world and S.world.site then S.world.rooms else {}) :: { any } do
		if r.area.role ~= "unlock" then
			continue
		end
		local m = map:WaitForChild(r.id)
		local function update()
			local open = player:GetAttribute("Open_" .. r.id) == true
			for i = 1, 4 do
				local wall = m:WaitForChild("Barrier" .. i) :: BasePart
				wall.CanCollide = not open
				wall.LocalTransparencyModifier = if open then 1 else 0
			end
			local prompt = m:WaitForChild("Price"):FindFirstChildOfClass("ProximityPrompt")
			if prompt then
				prompt.Enabled = not open
			end
		end
		player:GetAttributeChangedSignal("Open_" .. r.id):Connect(update)
		update()
	end
end
return S
