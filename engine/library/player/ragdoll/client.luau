--!strict
local RunService = game:GetService("RunService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local top: number? = nil
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.bar = ctx.systems["ui/toolbar"]
end
local function follow()
	local _, human = S.kit:Body()
	local limp = player:GetAttribute("Limp") == true
	if not human then
		return
	end
	-- The device owns its body, so it has to let go of it.
	human:SetStateEnabled(Enum.HumanoidStateType.GettingUp, not limp)
	if limp then
		human:ChangeState(Enum.HumanoidStateType.Physics)
	else
		human:ChangeState(Enum.HumanoidStateType.GettingUp)
	end
	human.AutoRotate = not limp
end
function S:Start()
	player:GetAttributeChangedSignal("Limp"):Connect(follow)
	if S.cfg.free then
		S.bar:Slot({ id = "Limp", name = S.cfg.label, icon = "sock", order = 9, letter = "R", use = function(pressed: boolean)
			if pressed then
				S.net:Request("limp", { on = player:GetAttribute("Limp") ~= true })
			end
		end })
	end
	if S.cfg.height > 0 then
		RunService.PreSimulation:Connect(function()
			local root, human = S.kit:Body()
			if not root or not human then
				top = nil
				return
			end
			if human.FloorMaterial == Enum.Material.Air and not player:GetAttribute("Flying") and not player:GetAttribute("Gliding") then
				top = math.max(top or root.Position.Y, root.Position.Y)
			elseif top then
				local height = top - root.Position.Y
				top = nil
				if height >= S.cfg.height then
					S.net:Request("landed", { height = math.min(5000, height) })
				end
			end
		end)
	end
end
return S
