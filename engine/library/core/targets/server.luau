--!strict
-- One way to hurt: players, creatures, enemies of npc/foes, towers and things.
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
type Entry = { model: Model, team: string, radius: number, name: string, dead: boolean, part: BasePart, options: any }
local things: { [any]: Entry } = {}
local last: { [Player]: { by: any, at: number, kind: string } } = {}
local since: { [Player]: number } = {}
local told: { [Player]: number } = {}
local function foeOf(who: any): number?
	return if S.foes and who:IsA("Folder") and who.Parent and who.Parent.Name == "Foes" then tonumber(string.sub(who.Name, 4)) else nil
end
function S:Team(who: any, team: string?)
	if who:IsA("Player") then
		who:SetAttribute("Side", team)
	elseif things[who] then
		things[who].team = team or "wild"
	end
end
function S:Side(who: any): string?
	if who:IsA("Player") then
		return who:GetAttribute("Side")
	end
	return if things[who] then things[who].team else "wild"
end
--- Makes a model something that can be hurt. options: health, team, name, radius.
function S:Add(model: Model, options: any): Model
	local o = options or {}
	local human = model:FindFirstChildOfClass("Humanoid")
	local part = model.PrimaryPart or model:FindFirstChildWhichIsA("BasePart", true)
	assert(part, "A target needs at least one part")
	local size = model:GetExtentsSize()
	things[model] = { model = model, team = o.team or "wild", radius = o.radius or math.clamp(math.max(size.X, size.Y, size.Z) / 2, 1, 14), name = o.name or model.Name, dead = false, part = part, options = o }
	if not human then
		model:SetAttribute("MaxHealth", o.health or 100)
		model:SetAttribute("Health", o.health or 100)
	end
	CollectionService:AddTag(model, "RisebrickTarget")
	model.Destroying:Once(function()
		things[model] = nil
	end)
	return model
end
function S:Remove(model: Model)
	things[model] = nil
	model:SetAttribute("Health", nil)
end
--- Whole again, for what stands up after a while.
function S:Restore(model: Model)
	local t = things[model]
	if t then
		t.dead = false
		model:SetAttribute("Health", model:GetAttribute("MaxHealth"))
	end
end
function S:Health(who: any): (number, number)
	if who:IsA("Player") then
		local _, human = S.kit:Body(who)
		return if human then human.Health else 0, if human then human.MaxHealth else 100
	end
	local human = who:FindFirstChildOfClass("Humanoid")
	if human then
		return human.Health, human.MaxHealth
	end
	return who:GetAttribute("Health") or 0, who:GetAttribute("MaxHealth") or 1
end
function S:Alive(who: any): boolean
	if who:IsA("Player") then
		return S.kit:Body(who) ~= nil and (not S.health or S.health:Alive(who))
	end
	local foe = foeOf(who)
	if foe then
		return (who:GetAttribute("Health") or 0) > 0
	end
	local t = things[who]
	return t ~= nil and not t.dead and who.Parent ~= nil and (S:Health(who)) > 0
end
function S:At(who: any): Vector3?
	if who:IsA("Player") then
		local root = S.kit:Body(who)
		return if root then root.Position else nil
	end
	local foe = foeOf(who)
	if foe then
		for _, f in S.foes:List() do
			if f.index == foe then
				return f.at + Vector3.new(0, 3, 0)
			end
		end
		return nil
	end
	local t = things[who]
	return if t and who.Parent then who:GetBoundingBox().Position else nil
end
local function safe(p: Player): boolean
	if os.clock() - (since[p] or -99) < S.cfg.protect then
		return true
	end
	local root = S.kit:Body(p)
	for _, zone in S.zones do
		if root and ((root.Position - zone.at) * Vector3.new(1, 0, 1)).Magnitude <= zone.radius then
			return true
		end
	end
	return false
end
--- May by hurt who? Games and blocks can add own answers to S.Rules: true, false or nil.
function S:Hostile(by: any, who: any): boolean
	if by == who then
		return false
	end
	for _, rule in S.Rules do
		local answer = rule(by, who)
		if answer ~= nil then
			return answer
		end
	end
	if by == nil then
		return true
	end
	local a = { team = S:Side(by), player = by:IsA("Player") }
	local b = { team = S:Side(who), player = who:IsA("Player") }
	if a.player and b.player and (safe(by) or safe(who)) then
		return false
	end
	return S.rules.hostile(S.cfg.players, a, b)
end
--- Everybody and everything alive: {who, at, r}. With by only what by may hurt.
function S:List(by: any?): { any }
	local out = {}
	local function add(who: any, at: Vector3?, r: number)
		if at and who ~= by and (by == nil or S:Hostile(by, who)) then
			table.insert(out, { who = who, at = at, r = r })
		end
	end
	for _, p in Players:GetPlayers() do
		if S:Alive(p) then
			add(p, S:At(p), 2.4)
		end
	end
	for model, t in things do
		if S:Alive(model) then
			add(model, S:At(model), t.radius)
		end
	end
	if S.foes then
		for _, f in S.foes:List() do
			local node = S.nodes:FindFirstChild("Foe" .. f.index)
			if node and f.state ~= "down" then
				add(node, f.at + Vector3.new(0, 2.5, 0), 2.8)
			end
		end
	end
	return out
end
--- The same within a radius, nearest first.
function S:Near(at: Vector3, radius: number, by: any?): { any }
	local out: { any } = {}
	for _, one in S:List(by) do
		one.far = math.max(0, (one.at - at).Magnitude - one.r)
		if one.far <= radius then
			table.insert(out, one)
		end
	end
	table.sort(out, function(a: any, b: any): boolean
		return a.far < b.far
	end)
	return out
end
--- A clear line between two points, walls of the map stop it.
function S:Clear(from: Vector3, to: Vector3, ignore: { any }?): boolean
	local way = to - from
	if way.Magnitude < 0.1 then
		return true
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map"), S.kit.folder }
	params.RespectCanCollide = true
	local hit = workspace:Raycast(from, way, params)
	for _, one in if hit then ignore or {} else {} do
		if hit and hit.Instance:IsDescendantOf(one) then
			return true
		end
	end
	return hit == nil
end
--- A shot: what it meets first and where it ends. thick widens it for small screens.
function S:Ray(from: Vector3, way: Vector3, range: number, by: any, thick: number?): (any, Vector3)
	local unit = way.Unit
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map"), S.kit.folder }
	params.RespectCanCollide = true
	local balls = S:List(by)
	for _, b in balls do
		b.r += thick or 0
	end
	local wall = workspace:Raycast(from, unit * range, params)
	local far = if wall then (wall.Position - from).Magnitude else range
	local at, i = S.rules.struck(from, unit, range, balls)
	if at and i and (at <= far or (wall and balls[i].who:IsA("Model") and wall.Instance:IsDescendantOf(balls[i].who))) then
		return balls[i].who, from + unit * at
	end
	return nil, from + unit * far
end
--- Hurts somebody. info: by, kind, push (studs a second), effect, seconds, crit. Returns what it took and whether they fell.
function S:Hurt(who: any, amount: number, info: any?): (number, boolean)
	local how = info or {}
	local by = how.by
	if not S:Alive(who) or amount <= 0 then
		return 0, false
	end
	if S.effects then
		if by and not how.fixed then
			amount *= S.effects:Factor(by, "damage")
		end
		amount *= S.effects:Factor(who, "taken")
	end
	for _, more in S.Factors do
		amount *= more(by, who, how.kind) or 1
	end
	if amount <= 0 then
		return 0, false
	end
	local at = S:At(who)
	local fell = false
	local foe = foeOf(who)
	if foe then
		local hero = if by and by:IsA("Player") then by else how.credit
		if not hero then
			return 0, false
		end
		local ok
		ok, fell = S.foes:Take(foe, hero, amount, how.push)
		if not ok then
			return 0, false
		end
	elseif who:IsA("Player") then
		local _, human = S.kit:Body(who)
		if by then
			last[who] = { by = by, at = os.clock(), kind = how.kind or "hit" }
		end
		if S.health then
			S.health:Damage(who, amount)
			fell = not S.health:Alive(who)
		elseif human then
			local left = human.Health - amount
			if left <= 0 then
				-- Died is fired by this, it must not count twice.
				told[who] = os.clock()
			end
			human.Health = math.max(0, human.Health - amount)
			fell = left <= 0
		end
		if how.push and not fell then
			S.kit:Push(who, how.push)
		end
	else
		local t = things[who]
		local human = who:FindFirstChildOfClass("Humanoid")
		if human then
			human.Health = math.max(0, human.Health - amount)
			fell = human.Health <= 0
		else
			local left = math.max(0, (who:GetAttribute("Health") or 0) - amount)
			who:SetAttribute("Health", left)
			fell = left <= 0
		end
		t.dead = fell
	end
	if how.effect and S.effects and not fell then
		S.effects:Give(who, how.effect, how.seconds, by)
	end
	if S.cfg.numbers and by and by:IsA("Player") and not foe and at then
		S.net:Send(by, "dealt", { at = at, n = math.floor(amount + 0.5), crit = how.crit == true, fell = fell })
	end
	S.Hurted:Fire(who, amount, by, how.kind or "hit")
	if fell then
		S.Fell:Fire(who, by, how.kind or "hit")
	end
	return amount, fell
end
--- Everything in a radius, less towards the edge, only what is not behind a wall.
function S:Blast(at: Vector3, radius: number, amount: number, info: any?): number
	local how = info or {}
	local n = 0
	for _, one in S:Near(at, radius, how.by) do
		if S:Clear(at + Vector3.new(0, 1, 0), one.at, { one.who }) then
			local away = one.at - at
			local mine = table.clone(how)
			if how.lift then
				mine.push = (if away.Magnitude > 0.1 then away.Unit else Vector3.zero) * how.lift + Vector3.new(0, how.lift * 0.6, 0)
			end
			S:Hurt(one.who, S.rules.fade(amount, one.far, radius), mine)
			n += 1
		end
	end
	return n
end
function S:Heal(who: any, amount: number): boolean
	if not S:Alive(who) then
		return false
	end
	local human: any = if who:IsA("Player") then select(2, S.kit:Body(who)) else who:FindFirstChildOfClass("Humanoid")
	local now, most = S:Health(who)
	if now >= most then
		return false
	end
	if human then
		human.Health = math.min(most, now + amount)
	else
		who:SetAttribute("Health", math.min(most, now + amount))
	end
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/targets"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.effects = ctx.systems["core/effects"]
	S.health = ctx.systems["player/health"]
	S.foes = ctx.systems["npc/foes"]
	S.Rules, S.Factors = {}, {}
	local signal = ctx.shared["core/signal"]
	S.Hurted = signal.new()
	S.Fell = signal.new()
	S.zones = {}
	for _, zone in cfg.safe do
		table.insert(S.zones, { at = S.kit:Spot(zone.spot).Position, radius = zone.radius })
	end
	if S.effects then
		S.effects.Hurts = function(who: any, amount: number, by: any, key: string)
			S:Hurt(who, amount, { by = by, kind = key, fixed = true })
		end
		S.effects.Heals = function(who: any, amount: number)
			S:Heal(who, amount)
		end
	end
end
function S:Start()
	if S.foes then
		S.nodes = workspace:WaitForChild("Foes")
	end
	S.kit:Each(function(p: Player)
		local function body(character: Model)
			since[p] = os.clock()
			local human = character:WaitForChild("Humanoid", 10) :: any
			if human then
				human.Died:Connect(function()
					-- Whoever jumps off a cliff to get away was still beaten.
					local one = last[p]
					last[p] = nil
					if os.clock() - (told[p] or -9) > 1 and not S.health then
						local fresh = one and os.clock() - one.at < 8
						S.Fell:Fire(p, if fresh then one.by else nil, "world")
					end
				end)
			end
		end
		p.CharacterAdded:Connect(body)
		if p.Character then
			body(p.Character)
			since[p] = nil :: any
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		last[p], since[p], told[p] = nil :: any, nil :: any, nil :: any
	end)
end
return S
