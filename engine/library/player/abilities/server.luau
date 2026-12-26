--!strict
local Players = game:GetService("Players")
local S = {} :: any
local states: { [Player]: any } = {}
local boosts: { [Player]: number } = {}
local function resolve(p: Player): any
	local c = p.Character
	local h = c and c:FindFirstChildOfClass("Humanoid")
	local r = c and c:FindFirstChild("HumanoidRootPart")
	if not h or h.Health <= 0 or not r or not r:IsA("BasePart") then
		return nil
	end
	local s = states[p]
	if not s or s.root ~= r then
		s = S.rules.new(S.cfg.capacity * (boosts[p] or 1))
		s.root = r
		s.h = h
		s.lamp = Instance.new("SpotLight")
		s.lamp.Name = "RisebrickLamp"
		s.lamp.Enabled = false
		s.lamp.Angle = 55
		s.lamp.Brightness = 3
		s.lamp.Range = 40
		s.lamp.Parent = r
		states[p] = s
	end
	return s
end
function S:Get(p: Player)
	return states[p]
end
function S:Boost(p: Player, m: number)
	boosts[p] = math.clamp(m, 1, 3)
	local s = states[p]
	if s then
		local cap = S.cfg.capacity * boosts[p]
		s.battery = math.max(0, s.battery + cap - s.max)
		s.max = cap
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/abilities"]
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
		boosts[p] = nil
	end)
	ctx.systems["core/net"]:Bind("ability", { key = { kind = "string", max = 8 } }, function(p, d)
		local s = resolve(p)
		if not s or s.root.Anchored or s.h.Sit then
			return false
		end
		if not S.rules.action(s, d.key, os.clock(), s.h.FloorMaterial ~= Enum.Material.Air, cfg.dashCooldown) then
			return false
		end
		if d.key == "Dash" then
			s.root.AssemblyLinearVelocity = s.root.CFrame.LookVector * 65
		elseif d.key == "Jump" then
			s.root.AssemblyLinearVelocity += Vector3.new(0, 50 - s.root.AssemblyLinearVelocity.Y, 0)
		end
		return true
	end)
end
function S:Start()
	while true do
		local dt = task.wait(0.2)
		for _, p in Players:GetPlayers() do
			local s = resolve(p)
			if not s then
				continue
			end
			s.moving = s.h.MoveDirection.Magnitude > 0.1
			-- In a hiding place the flashlight rests and comes back afterwards.
			local on = s.light
			local resting = p:GetAttribute("Hidden") == true
			s.light = on and not resting
			S.rules.tick(s, dt, s.h.FloorMaterial ~= Enum.Material.Air, s.moving)
			s.h.WalkSpeed = if s.sprint then S.cfg.speed elseif s.crouch then 8 else 16
			s.lamp.Enabled = s.light
			p:SetAttribute("Battery", math.floor(100 * s.battery / s.max))
			p:SetAttribute("Stamina", math.floor(s.stamina))
			p:SetAttribute("Crouching", s.crouch)
			p:SetAttribute("Light", s.light)
			s.light = s.light or on and resting
		end
	end
end
return S
