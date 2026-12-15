--!strict
local Players = game:GetService("Players")
local S = {} :: any
local teams: { [Player]: string } = {}
local cooldown: { [Player]: number } = {}
local targets: { [Model]: string } = {}
-- Rays ignore the attacker's own body; arms and tools never block a hit.
local function sight(from: Model, origin: Vector3, delta: Vector3, target: Model): boolean
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { from }
	local hit = workspace:Raycast(origin, delta, params)
	return hit ~= nil and hit.Instance:IsDescendantOf(target)
end
-- An NPC with a Humanoid that players may hit, e.g. a monster or a dummy.
function S:Target(model: Model, team: string?)
	assert(model:FindFirstChildOfClass("Humanoid"), "target needs a Humanoid")
	targets[model] = team or "npc"
	model.Destroying:Connect(function()
		targets[model] = nil
	end)
end
function S:Enable(p: Player, team: string)
	teams[p] = team
end
function S:Disable(p: Player)
	teams[p] = nil
end
function S:Init(cfg: any, ctx: any)
	S.Hit = ctx.shared["core/signal"].new()
	local health = ctx.systems["player/health"]
	local rules = ctx.shared["player/combat"]
	Players.PlayerRemoving:Connect(function(p)
		teams[p] = nil
		cooldown[p] = nil
	end)
	ctx.systems["core/net"]:Bind(
		"tag",
		{ id = { kind = "integer", min = -100, max = 9007199254740991 }, ranged = { kind = "boolean" } },
		function(p, d)
			local other = Players:GetPlayerByUserId(d.id)
			if not other or other == p or not health:Alive(p) or not health:Alive(other) then
				return false
			end
			local a, b = p.Character, other.Character
			if not a or not b then
				return false
			end
			local origin = a:GetPivot()
			local delta = b:GetPivot().Position - origin.Position
			local clear = sight(a, origin.Position, delta, b)
			local now = os.clock()
			if
				not rules.allowed(
					teams[p],
					teams[other],
					delta.Magnitude,
					origin.LookVector:Dot(delta.Unit),
					clear,
					cooldown[p] or 0,
					now,
					if d.ranged then cfg.distance else cfg.reach
				)
			then
				return false
			end
			cooldown[p] = now + cfg.cooldown
			health:Damage(other, cfg.power)
			S.Hit:Fire(p, other)
			return true
		end
	)
	-- Server picks the target itself: the client only says "swing".
	ctx.systems["core/net"]:Bind("swing", { ranged = { kind = "boolean" } }, function(p, d)
		local a = p.Character
		local now = os.clock()
		if not a or not health:Alive(p) or now < (cooldown[p] or 0) then
			return false
		end
		local origin = a:GetPivot()
		local candidates: { any } = {}
		local refs: { Model } = {}
		local function add(model: Model, team: string?, npc: boolean)
			local delta = model:GetPivot().Position - origin.Position
			local n = delta.Magnitude
			if n > cfg.distance or n < 0.01 then
				return
			end
			table.insert(candidates, {
				team = team,
				npc = npc,
				distance = n,
				dot = origin.LookVector:Dot(delta.Unit),
				clear = sight(a, origin.Position, delta, model),
			})
			table.insert(refs, model)
		end
		for other, team in teams do
			if other ~= p and other.Character and health:Alive(other) then
				add(other.Character, team, false)
			end
		end
		for model, team in targets do
			local h = model:FindFirstChildOfClass("Humanoid")
			if h and h.Health > 0 and model.Parent then
				add(model, team, true)
			end
		end
		local i = rules.pick(teams[p], candidates, if d.ranged then cfg.distance else cfg.reach)
		if not i then
			return false
		end
		cooldown[p] = now + cfg.cooldown
		local target: Model = refs[i]
		local victim = Players:GetPlayerFromCharacter(target)
		if victim then
			health:Damage(victim, cfg.power)
		else
			local h = target:FindFirstChildOfClass("Humanoid") :: Humanoid?
			if h then
				h:TakeDamage(cfg.power)
			end
		end
		S.Hit:Fire(p, victim or target)
		return true
	end)
end
return S
