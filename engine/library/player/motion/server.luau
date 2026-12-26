--!strict
local S = {} :: any
local turn: { [Player]: number } = {}
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["player/motion"]
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		turn[p] = nil
	end)
end
-- Clients follow the attributes, so late visitors see running motions too.
function S:Play(p: Player, name: string)
	assert(S.rules.motions[name], "Unknown motion " .. name)
	turn[p] = (turn[p] or 0) + 1
	p:SetAttribute("Motion", name)
	p:SetAttribute("MotionTurn", turn[p])
end
function S:Stop(p: Player)
	p:SetAttribute("Motion", nil)
end
return S
