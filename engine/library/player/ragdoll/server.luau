--!strict
-- A body without strength: joints of the character become loose ball joints.
local Players = game:GetService("Players")
local S = {} :: any
local down: { [Player]: number } = {}
local locked: { [Player]: boolean } = {}
local function joints(character: Model): { Motor6D }
	local out = {}
	for _, one in character:GetDescendants() do
		if one:IsA("Motor6D") and S.rules.limits[one.Name] and one.Part0 and one.Part1 then
			table.insert(out, one)
		end
	end
	return out
end
local function loosen(character: Model)
	for _, motor in joints(character) do
		local a, b = Instance.new("Attachment"), Instance.new("Attachment")
		a.CFrame, b.CFrame = motor.C0, motor.C1
		a.Name, b.Name = "Limp", "Limp"
		a.Parent, b.Parent = motor.Part0, motor.Part1
		local ball = Instance.new("BallSocketConstraint")
		ball.Name = "Limp"
		ball.Attachment0, ball.Attachment1 = a, b
		ball.LimitsEnabled, ball.TwistLimitsEnabled = true, true
		ball.UpperAngle = S.rules.limits[motor.Name]
		ball.TwistLowerAngle, ball.TwistUpperAngle = -30, 30
		ball.Parent = motor.Part0
		motor.Enabled = false
		local part = motor.Part1 :: BasePart
		part:SetAttribute("Solid", part.CanCollide)
		part.CanCollide = true
	end
end
local function tighten(character: Model)
	for _, motor in joints(character) do
		motor.Enabled = true
		local part = motor.Part1 :: BasePart
		part.CanCollide = part:GetAttribute("Solid") == true
	end
	for _, one in character:GetDescendants() do
		if one.Name == "Limp" then
			one:Destroy()
		end
	end
end
function S:Down(p: Player): boolean
	return down[p] ~= nil
end
function S:Up(p: Player)
	if not down[p] then
		return
	end
	down[p], locked[p] = nil, nil
	p:SetAttribute("Limp", nil)
	if p.Character then
		tighten(p.Character)
	end
	S.Rose:Fire(p)
end
--- Knocks somebody over for some seconds, with a push if wanted.
function S:Fall(p: Player, seconds: number?, push: Vector3?): boolean
	local root = S.kit:Body(p)
	if not root or (S.effects and S.effects:Has(p, "immune")) then
		return false
	end
	local till = os.clock() + (seconds or S.cfg.seconds)
	local fresh = down[p] == nil
	down[p], locked[p] = math.max(down[p] or 0, till), true
	if fresh then
		loosen(p.Character :: Model)
		p:SetAttribute("Limp", true)
		S.Fell:Fire(p)
	end
	if push then
		S.kit:Push(p, push)
	end
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/ragdoll"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.effects = ctx.systems["core/effects"]
	S.targets = ctx.systems["core/targets"]
	S.Fell, S.Rose = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	S.net:Bind("limp", { on = { kind = "boolean" } }, function(p: Player, d: any)
		if not cfg.free or locked[p] then
			return false
		end
		if d.on then
			local ok = S:Fall(p, 600)
			locked[p] = nil
			return ok
		end
		S:Up(p)
		return true
	end)
	S.net:Bind("landed", { height = { kind = "number", min = 0, max = 5000 } }, function(p: Player, d: any)
		local falls, hurt = S.rules.fall(d.height, cfg.height, cfg.hurt)
		if falls and S:Fall(p) and hurt > 0 then
			local _, human = S.kit:Body(p)
			if human then
				human:TakeDamage(hurt)
			end
		end
		return falls
	end)
	Players.PlayerRemoving:Connect(function(p)
		down[p], locked[p] = nil, nil
	end)
end
function S:Start()
	local targets = S.targets
	if targets and S.cfg.blow > 0 then
		targets.Hurted:Connect(function(who: any, amount: number, by: any)
			if typeof(who) == "Instance" and (who :: any):IsA("Player") and amount >= S.cfg.blow then
				local root, from = S.kit:Body(who), if typeof(by) == "Instance" and (by :: any):IsA("Player") then S.kit:Body(by :: any) else nil
				local way = if root and from then root.Position - from.Position else Vector3.zero
				way = if way.Magnitude > 0.1 then way.Unit else Vector3.zero
				S:Fall(who, nil, way * 45 + Vector3.new(0, 22, 0))
			end
		end)
	end
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			down[p], locked[p] = nil, nil
			p:SetAttribute("Limp", nil)
		end)
	end)
	S.kit:Every(0.1, function()
		for p, till in table.clone(down) do
			if os.clock() >= till then
				S:Up(p)
			end
		end
	end)
end
return S
