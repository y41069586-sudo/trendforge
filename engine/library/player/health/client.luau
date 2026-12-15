--!strict
local Players = game:GetService("Players")
local S = {}
function S:Init(_cfg: any, ctx: any)
	local party = ctx.systems["core/party"]
	local function follow(data: any)
		local target = Players.LocalPlayer
		if data.members[tostring(target.UserId)] ~= "alive" then
			for _, p in Players:GetPlayers() do
				if data.members[tostring(p.UserId)] == "alive" then
					target = p
					break
				end
			end
		end
		local h = target.Character and target.Character:FindFirstChildOfClass("Humanoid")
		local cam = workspace.CurrentCamera
		if h and cam then
			cam.CameraSubject = h
		end
	end
	party.Changed:Connect(follow)
	if party:Snapshot() then
		follow(party:Snapshot())
	end
end
return S
