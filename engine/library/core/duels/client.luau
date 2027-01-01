--!strict
-- A button beside whoever stands near: asks for a duel.
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local S = {} :: any
local slot: any = nil
local function near(): Player?
	local root = S.kit:Body()
	local best: Player?, far: number = nil, 12
	for _, p in Players:GetPlayers() do
		local other = p.Character and p.Character.PrimaryPart
		if p ~= player and root and other and not p:GetAttribute("Duel") then
			local d = (other.Position - root.Position).Magnitude
			if d < far then
				best, far = p, d
			end
		end
	end
	return best
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
end
function S:Start()
	while S.cfg.ask do
		task.wait(0.4)
		local other = if player:GetAttribute("Duel") then nil else near()
		if other and not slot then
			slot = S.bar:Slot({ id = "Duel", name = S.cfg.button, icon = "sword", order = 9, letter = "V", use = function(down: boolean)
				local who = near()
				if down and who then
					S.net:Request("duelask", { who = who.UserId })
				end
			end })
		elseif not other and slot then
			slot:Remove()
			slot = nil
		end
	end
end
return S
