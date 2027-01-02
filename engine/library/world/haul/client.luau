--!strict
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local drop: any, throw: any, lift: any = nil, nil, nil
local function near(): Player?
	local root = S.kit:Body()
	local best: Player?, far: number = nil, S.cfg.reach + 2
	for _, p in Players:GetPlayers() do
		local other = p.Character and p.Character.PrimaryPart
		if p ~= player and root and other and not p:GetAttribute("Carried") then
			local d = (other.Position - root.Position).Magnitude
			if d < far then
				best, far = p, d
			end
		end
	end
	return best
end
local function show()
	local full = player:GetAttribute("Carries") ~= nil
	if full and not drop then
		drop = S.bar:Slot({ id = "Drop", name = S.cfg.drop, icon = "bag", order = 1, letter = "G", use = function(down: boolean)
			if down then
				S.net:Request("letgo", { throw = false })
			end
		end })
		throw = S.bar:Slot({ id = "Throw", name = S.cfg.throw, icon = "rocket", order = 1.1, letter = "T", use = function(down: boolean)
			if down then
				S.net:Request("letgo", { throw = true })
			end
		end })
	elseif not full and drop then
		drop:Remove()
		throw:Remove()
		drop, throw = nil, nil
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
end
function S:Start()
	player:GetAttributeChangedSignal("Carries"):Connect(show)
	UserInputService.JumpRequest:Connect(function()
		if player:GetAttribute("Carried") then
			S.net:Request("wriggle", {})
		end
	end)
	if not S.cfg.people then
		return
	end
	while true do
		task.wait(0.3)
		local other = if player:GetAttribute("Carries") or player:GetAttribute("Carried") then nil else near()
		if other and not lift then
			lift = S.bar:Slot({ id = "Lift", name = S.cfg.lift, icon = "dumbbell", order = 1.2, letter = "G", use = function(down: boolean)
				local who = near()
				if down and who then
					S.net:Request("lift", { who = who.UserId })
				end
			end })
		elseif not other and lift then
			lift:Remove()
			lift = nil
		end
	end
end
return S
