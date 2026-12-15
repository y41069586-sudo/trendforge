--!strict
local Players = game:GetService("Players")
local Pathfinding = game:GetService("PathfindingService")
local S = {} :: any
local agents: { [Model]: any } = {}
function S:Noise(pos: Vector3, r: number)
	for _, a in agents do
		if (a.root.Position - pos).Magnitude <= math.clamp(r, 0, 100) then
			a.noise = pos
		end
	end
end

local function update(a: any)
	local pos = a.root.Position
	local closest, dist, seen = nil, math.huge, nil
	local group = Players:GetPlayers()
	local t = os.clock()
	local chased = if a.mode == "chase" then a.target else nil
	local lamps = S.systems["world/lighting-zones"]
	for _, p in group do
		if not S.health:Alive(p) then
			continue
		end
		local c = p.Character
		local root = c and c:FindFirstChild("HumanoidRootPart")
		if not c or not root or not root:IsA("BasePart") then
			continue
		end
		local d = root.Position - pos
		local n = d.Magnitude
		if S.hiding:Hidden(p) then
			local hunt = S.rules.hunt(a, p, p == chased, n, t, S.cfg)
			if hunt == "track" then
				a.noise = root.Position
			elseif hunt == "expose" then
				S.hiding:Expose(p)
				S.health:Damage(p, S.cfg.damage)
				a.hit = t + 2
			end
			continue
		end
		local flags = S.abilities:Get(p)
		if flags and S.abilityRules.loud(flags, flags.moving == true) and n < 28 then
			a.noise = root.Position
		end
		if n >= dist or n > S.cfg.range * 1.4 then
			continue
		end
		-- Ignore the agent's own body so its arms and head never block sight.
		a.ray.FilterDescendantsInstances = { a.model }
		local ray = workspace:Raycast(pos, d, a.ray)
		local clear = not ray or ray.Instance:IsDescendantOf(c)
		local dot = if n < 1 then 1 else a.root.CFrame.LookVector:Dot(d.Unit)
		local lit = (flags and flags.light) or (lamps ~= nil and lamps:Lit(root.Position))
		if S.rules.sees(n, dot, clear, lit == true, S.cfg.range, flags and flags.crouch) then
			closest, dist, seen = p, n, root.Position
		end
	end
	local previous = a.target
	local mode = S.rules.step(a, closest, seen, a.noise, t, S.cfg)
	a.mode = mode
	a.noise = nil
	if mode == "warning" then
		if previous ~= closest then
			S.Warning:Fire(closest, S.cfg.notice)
		end
		a.h:MoveTo(pos)
		return
	end
	if mode == "chase" and dist < 4 and t >= a.hit then
		a.hit = t + 2
		S.health:Damage(closest, S.cfg.damage)
	end
	a.h.WalkSpeed = if mode == "chase" then math.min(18, 13 + #group) else 8
	if (pos - a.route[a.index]).Magnitude < 4 then
		a.index = a.index % #a.route + 1
	end
	local path = Pathfinding:CreatePath()
	local ok = pcall(function()
		path:ComputeAsync(pos, a.last or a.route[a.index])
	end)
	if ok and path.Status == Enum.PathStatus.Success then
		local point = path:GetWaypoints()[2]
		if point then
			if point.Action == Enum.PathWaypointAction.Jump then
				a.h.Jump = true
			end
			a.h:MoveTo(point.Position)
		end
	else
		a.index = a.index % #a.route + 1
	end
	path:Destroy()
end
function S:Register(model: Model, route: { Vector3 }, escape: Vector3)
	local root = model:FindFirstChild("HumanoidRootPart")
	local h = model:FindFirstChildOfClass("Humanoid")
	assert(
		root and root:IsA("BasePart") and h and #route > 0 and (escape - root.Position).Magnitude > 10,
		"invalid agent"
	)
	assert(not agents[model] and S.count < S.cfg.limit, "agent limit")
	if root:CanSetNetworkOwnership() then
		root:SetNetworkOwner(nil)
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local a = { model = model, root = root, h = h, route = route, index = 1, hit = 0, ray = params }
	agents[model] = a
	S.count += 1
	task.spawn(function()
		while model.Parent and h.Health > 0 do
			update(a)
			task.wait(S.cfg.interval)
		end
		agents[model] = nil
		S.count -= 1
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.count = 0
	S.rules = ctx.shared["npc/agent"]
	S.Warning = ctx.shared["core/signal"].new()
	S.health = ctx.systems["player/health"]
	S.hiding = ctx.systems["world/hiding"]
	S.abilities = ctx.systems["player/abilities"]
	S.abilityRules = ctx.shared["player/abilities"]
	-- Optional: lamps from world/lighting-zones make targets visible from afar.
	S.systems = ctx.systems
end
return S
