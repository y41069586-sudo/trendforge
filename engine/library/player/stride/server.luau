--!strict
local Players = game:GetService("Players")
local S = {} :: any
local before: { [Player]: Vector3 } = {}
local rest: { [Player]: number } = {}
local part: { [Player]: number } = {}
local ends: { { from: BasePart, to: BasePart } } = {}

function S:Walk(p: Player): number
	local cfg = S.cfg
	return S.rules.walk(S.training:Power(p), cfg.soft, cfg.curve, cfg.top)
end
-- The stage that comes next. One more than there are when all are done.
function S:Stage(p: Player): number
	local d = S.save:Get(p)
	return (d and d.stage or 0) + 1
end
local function pace(p: Player)
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	if h then
		h.WalkSpeed = S:Walk(p)
	end
end
local function lead(p: Player)
	local next = S:Stage(p)
	local rebirth = S.systems["player/rebirth"]
	local better = S.training:Next(p)
	if better and (S.money:Balance(p, "Coins") or 0) < better.price then
		better = nil
	end
	local title, hint, kind = S.rules.goal({
		stages = S.cfg.stages,
		next = next,
		power = S.training:Power(p),
		word = S.training.cfg.word,
		short = S.short,
		better = better,
		rebirth = if rebirth then { need = rebirth:Need(p), factor = S.short(rebirth:Factor(p, 1)) } else nil,
	})
	p:SetAttribute("Stage", next)
	if p:GetAttribute("Led") then
		return
	end
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	local at: Vector3? = nil
	if kind == "train" then
		at = S.training:Spot(S.training:Tier(p))
	elseif kind == "buy" then
		at = S.training:Spot(S.training:Tier(p) + 1)
	elseif kind == "run" then
		local active = S:Active(p)
		at = if active then ends[active].to.Position else S:Entry(p, next)
	end
	p:SetAttribute("GoalAt", at)
end
-- The start closest to a player among the stages that are open.
function S:Entry(p: Player, next: number): Vector3
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local best: Vector3 = ends[1].from.Position
	if root and root:IsA("BasePart") then
		for i = 2, math.min(next, #ends) do
			local at = ends[i].from.Position
			if (at - root.Position).Magnitude < (best - root.Position).Magnitude then
				best = at
			end
		end
	end
	return best
end
-- To the start of an open stage, or to the first floor with 0.
function S:Travel(p: Player, stage: number): boolean
	local character = p.Character
	if not character or stage > S:Stage(p) or stage > #ends then
		return false
	end
	S.training:End(p)
	before[p] = nil
	local at: CFrame? = nil
	if stage > 0 then
		local gate = ends[stage].from
		-- Two steps in front of the line, so the run starts by running.
		at = gate.CFrame * CFrame.new(0, 3.5 - gate.Size.Y / 2, 8) 
	else
		local spawn = workspace:FindFirstChildWhichIsA("SpawnLocation", true)
		at = if spawn then spawn.CFrame + Vector3.new(0, 4, 0) else nil
	end
	if not at then
		return false
	end
	character:PivotTo(at)
	return true
end
-- The stage a player is on right now.
function S:Active(p: Player): number?
	for i, stage in S.cfg.stages do
		local run = S.checks:Progress(p, stage.route)
		if run and run.started then
			return i
		end
	end
	return nil
end
local function look(p: Player, seconds: number)
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not h or not root or not root:IsA("BasePart") or h.Health <= 0 or h.SeatPart then
		before[p] = nil
		return
	end
	local at = root.Position
	local last = before[p] or at
	before[p] = at
	if h.FloorMaterial == Enum.Material.Air or S.training:Training(p) then
		return
	end
	local way = S.rules.walked(((at - last) * Vector3.new(1, 0, 1)).Magnitude, h.WalkSpeed, seconds)
	local n: number
	n, rest[p] = S.rules.steps(rest[p] or 0, way, S.cfg.stride)
	if n == 0 then
		return
	end
	S.Walked:Fire(p, n)
	local active = S:Active(p)
	local more = n * (if active then S.cfg.stages[active].gain else 1) * S.training:Factor(p) + (part[p] or 0)
	part[p] = more % 1
	if S.training:Add(p, math.floor(more)) then
		S.Grew:Fire(p, math.floor(more))
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/stride"]
	S.systems = ctx.systems
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.training = ctx.systems["player/training"]
	S.checks = ctx.systems["world/checkpoints"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	local signal = ctx.shared["core/signal"]
	S.Cleared, S.Grew, S.Walked = signal.new(), signal.new(), signal.new()
	local map = workspace:WaitForChild("Map")
	local gates: { [string]: number } = {}
	for _, r in ctx.world.site.routes do
		gates[r.id] = r.gates
	end
	local index: { [string]: number } = {}
	for i, stage in cfg.stages do
		index[stage.route] = i
		local model = map:WaitForChild(stage.route)
		ends[i] = {
			from = model:WaitForChild("Gate1") :: BasePart,
			to = model:WaitForChild("Gate" .. gates[stage.route]) :: BasePart,
		}
	end
	-- Bought speed makes every step count more. It opens no stage by itself.
	table.insert(S.training.Factors, function(p: Player)
		return tonumber(p:GetAttribute("PerkSpeed")) or 1
	end)
	S.checks.Finished:Connect(function(p: Player, route: string)
		local i = index[route]
		if not i then
			return
		end
		local coins = cfg.stages[i].coins
		if coins > 0 then
			S.money:Earn(p, "Coins", coins)
		end
		S.save:Update(p, function(d)
			if (d.stage or 0) >= i then
				return false
			end
			d.stage = i
			return true
		end)
		S.Cleared:Fire(p, i, coins)
		lead(p)
	end)
	ctx.systems["core/net"]:Bind("travel", { stage = { kind = "integer", min = 0, max = 12 } }, function(p: Player, data: any)
		return S:Travel(p, data.stage)
	end)
	local rebirth = ctx.systems["player/rebirth"]
	if rebirth then
		-- A new start opens the stages again.
		table.insert(rebirth.Resets, function(d: any)
			d.stage = 0
		end)
		rebirth.Reborn:Connect(function(p: Player)
			S:Travel(p, 0)
			lead(p)
		end)
	end
end
function S:Start()
	local function join(p: Player)
		p.CharacterAdded:Connect(function(character)
			character:WaitForChild("Humanoid")
			before[p] = nil
			pace(p)
		end)
		p:GetAttributeChangedSignal("Power"):Connect(function()
			pace(p)
		end)
		pace(p)
		lead(p)
	end
	Players.PlayerAdded:Connect(join)
	for _, p in Players:GetPlayers() do
		join(p)
	end
	S.save.Ready:Connect(function(p: Player)
		pace(p)
		lead(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		before[p], rest[p], part[p] = nil, nil, nil
	end)
	local last = workspace:GetServerTimeNow()
	local turn = 0
	while true do
		task.wait(0.2)
		local now = workspace:GetServerTimeNow()
		turn += 1
		for _, p in Players:GetPlayers() do
			look(p, now - last)
			if turn % 5 == 0 then
				lead(p)
			end
		end
		last = now
	end
end
return S
