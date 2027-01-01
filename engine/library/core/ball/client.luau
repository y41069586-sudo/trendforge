--!strict
-- Hold the button for a harder shot. It is there only on the field.
local RunService = game:GetService("RunService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local slot: any = nil
local from: number? = nil
local function charge(): number
	return if from then math.clamp((os.clock() - from) / S.cfg.charge, 0, 1) else 0
end
local function use(down: boolean)
	if down then
		from = os.clock()
		return
	end
	if not from then
		return
	end
	local power = charge()
	from = nil
	local _, look = S.kit:Aim(200)
	S.net:Ask("ballhit", { x = math.clamp(look.X, -1, 1), y = math.clamp(look.Y, -1, 1), z = math.clamp(look.Z, -1, 1), charge = power }, function(ok)
		if slot and not ok then
			S.style:Act("deny", slot.frame)
		end
	end)
	if slot then
		slot:Count("")
		slot:Cool(0.4)
	end
end
local function arrange()
	local team = player:GetAttribute("BallTeam")
	if team and not slot then
		slot = S.bar:Slot({ id = "Ball", name = S.cfg.button, icon = S.cfg.icon, order = 1, letter = "F", use = use })
	elseif not team and slot then
		slot:Remove()
		slot, from = nil, nil
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
end
function S:Start()
	player:GetAttributeChangedSignal("BallTeam"):Connect(arrange)
	arrange()
	RunService.Heartbeat:Connect(function()
		if slot and from then
			slot:Count(`{math.floor(charge() * 100)}%`)
		end
	end)
end
return S
