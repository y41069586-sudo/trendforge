--!strict
-- Things one picks up, carries, throws, hands on and brings somewhere.
local Players = game:GetService("Players")
local S = {} :: any
type Load = { model: Model, root: BasePart, kind: any, home: CFrame?, by: { Player }, gone: boolean, free: number, body: Player? }
local loads: { [Model]: Load } = {}
local hands: { [Player]: Load } = {}
local kinds: { [string]: any } = {}
local bring: { [string]: { at: Vector3, goal: any } } = {}
local function weld(load: Load, p: Player, on: boolean)
	local old = load.root:FindFirstChild("Held")
	if old then
		old:Destroy()
	end
	local root = S.kit:Body(p)
	if on and root then
		local size = load.model:GetExtentsSize()
		load.model:PivotTo(root.CFrame * CFrame.new(0, if load.kind.over then 2.4 else -1 - math.min(1.5, size.Y / 2) + 0.9, if load.kind.over then 0 else -1.2 - size.Z / 2))
		local held = Instance.new("WeldConstraint")
		held.Name = "Held"
		held.Part0, held.Part1 = root, load.root
		held.Parent = load.root
	end
	for _, part in load.model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Massless = on
			part.CanCollide = not on and part:GetAttribute("Solid") ~= false
			part.Anchored = false
		end
	end
end
local function pace(load: Load)
	for _, p in load.by do
		S.effects:Bonus(p, "haul", { speed = S.rules.pace(load.kind.weight, #load.by) })
	end
end
--- What somebody carries: the key and the model.
function S:Holds(p: Player): (string?, Model?)
	local load = hands[p]
	return if load then load.kind.key else nil, if load then load.model else nil
end
--- Lets go. With throw it flies where one looks.
function S:Drop(p: Player, throw: boolean?): boolean
	local load = hands[p]
	if not load then
		return false
	end
	hands[p] = nil
	local i = table.find(load.by, p)
	if i then
		table.remove(load.by, i)
	end
	S.effects:Bonus(p, "haul", nil)
	S.motion:Stop(p)
	p:SetAttribute("Carries", nil)
	if load.body then
		load.body:SetAttribute("Carried", nil)
		local human = load.body.Character and load.body.Character:FindFirstChildOfClass("Humanoid")
		if human then
			human.PlatformStand = false
		end
	end
	if #load.by > 0 then
		weld(load, load.by[1], true)
		pace(load)
		return true
	end
	weld(load, p, false)
	load.free = os.clock()
	local root = S.kit:Body(p)
	if throw and root and load.kind.throw > 0 then
		local v = S.rules.throw(root.CFrame.LookVector, load.kind.throw, load.kind.weight)
		if load.body then
			S.kit:Push(load.body, v)
		else
			load.root.AssemblyLinearVelocity = v
		end
		S.motion:Play(p, "throw")
	end
	S.Dropped:Fire(p, load.kind.key, load.model, throw == true)
	return true
end
--- Takes a thing into the hands. Loads for two are lifted together.
function S:Take(p: Player, model: Model): boolean
	local load, root = loads[model], S.kit:Body(p)
	if not load or load.gone or not root or hands[p] or #load.by >= load.kind.hands or p:GetAttribute("Carried") then
		return false
	end
	if (load.root.Position - root.Position).Magnitude > S.cfg.reach + model:GetExtentsSize().Magnitude / 2 then
		return false
	end
	if #load.by > 0 and load.kind.hands < 2 then
		return false
	end
	table.insert(load.by, p)
	hands[p] = load
	if #load.by == 1 then
		weld(load, p, true)
	end
	pace(load)
	S.motion:Play(p, "carry")
	p:SetAttribute("Carries", load.kind.name)
	S.Taken:Fire(p, load.kind.key, model)
	return true
end
--- Puts a thing into the world that can be carried. home: it comes back there.
function S:Add(key: string, at: CFrame, home: boolean?): Model
	local kind = kinds[key]
	assert(kind, "There is no thing " .. key)
	local model = S.models:Make(kind.model, { scale = kind.scale, loose = true })
	model.Name = "Load_" .. key
	local root = model.PrimaryPart :: BasePart
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored = false
			part:SetAttribute("Solid", part.CanCollide)
		end
	end
	model:PivotTo(at)
	model.Parent = S.kit.folder
	local load: Load = { model = model, root = root, kind = kind, home = if home then at else nil, by = {}, gone = false, free = os.clock() }
	loads[model] = load
	S.zones:Prompt(root, kind.prompt, function(p: Player)
		local ok = S:Take(p, model)
		if S.feel then
			S.feel:Cue(p, if ok then "step" else "deny", { at = root.Position, text = if ok then nil else S.cfg.full })
		end
	end, S.cfg.reach + 2, 0)
	return model
end
--- Lifts another player. They come free by jumping.
function S:Lift(p: Player, other: Player): boolean
	local root, body = S.kit:Body(p), S.kit:Body(other)
	local character = other.Character
	if not root or not body or not character or p == other or hands[p] or hands[other] or other:GetAttribute("Carried") or (root.Position - body.Position).Magnitude > S.cfg.reach + 3 or not S.MayLift(p, other) then
		return false
	end
	local human = character:FindFirstChildOfClass("Humanoid") :: Humanoid
	human.PlatformStand = true
	local load: Load = { model = character, root = body, kind = { key = "player", name = other.DisplayName, weight = S.cfg.person, hands = 1, over = true, throw = S.cfg.toss }, by = { p }, gone = false, free = 0, body = other }
	body.CFrame = root.CFrame * CFrame.new(0, 3.2, 0) * CFrame.Angles(0, 0, math.rad(90))
	local held = Instance.new("WeldConstraint")
	held.Name = "Held"
	held.Part0, held.Part1 = root, body
	held.Parent = body
	hands[p] = load
	other:SetAttribute("Carried", p.Name)
	p:SetAttribute("Carries", other.DisplayName)
	pace(load)
	S.motion:Play(p, "lift")
	S.Taken:Fire(p, "player", character)
	return true
end
--- Replace it: who may lift whom.
function S.MayLift(_p: Player, _other: Player): boolean
	return true
end
local function remove(load: Load)
	load.gone = true
	loads[load.model] = nil
	for _, p in table.clone(load.by) do
		S:Drop(p)
	end
	local key, home = load.kind.key, load.home
	load.model:Destroy()
	if home then
		task.delay(load.kind.back, function()
			S:Add(key, home, true)
		end)
	end
end
--- A place that takes things: {takes, gives, stat, radius, keep}
function S:Goal(name: string, at: Vector3, goal: any)
	bring[name] = { at = at, goal = goal }
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/haul"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.effects = ctx.systems["core/effects"]
	S.models = ctx.systems["world/models"]
	S.zones = ctx.systems["world/triggers"]
	S.motion = ctx.systems["player/motion"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.feel = ctx.systems["fx/feel"]
	local signal = ctx.shared["core/signal"]
	S.Taken, S.Dropped, S.Delivered = signal.new(), signal.new(), signal.new()
	for _, k in cfg.things do
		kinds[k.key] = k
	end
	S.net:Bind("letgo", { throw = { kind = "boolean" } }, function(p: Player, d: any)
		return S:Drop(p, d.throw)
	end, true)
	S.net:Bind("lift", { who = { kind = "integer", min = 0, max = 9007199254740991 } }, function(p: Player, d: any)
		local other = Players:GetPlayerByUserId(d.who)
		return cfg.people and other ~= nil and S:Lift(p, other)
	end)
	S.net:Bind("wriggle", {}, function(p: Player)
		for holder, load in hands do
			if load.body == p then
				return S:Drop(holder)
			end
		end
		return false
	end)
	Players.PlayerRemoving:Connect(function(p)
		S:Drop(p)
		for holder, load in table.clone(hands) do
			if load.body == p then
				S:Drop(holder)
			end
		end
	end)
end
function S:Start()
	for _, k in S.cfg.things do
		for _, name in string.split(k.spots, " ") do
			if name ~= "" then
				S:Add(k.key, S.kit:Spot(name) * CFrame.new(0, 0.2, 0), true)
			end
		end
	end
	for _, goal in S.cfg.goals do
		local at = S.kit:Spot(goal.spot)
		S:Goal(goal.key, at.Position, goal)
		if goal.model ~= "" then
			S.kit:Make(goal.model, at, goal.scale, false)
		else
			local ring = S.kit:Part("Goal_" .. goal.key, Vector3.new(goal.radius * 2, 0.2, goal.radius * 2), at * CFrame.new(0, 0.1, 0), Color3.fromHex(goal.color))
			ring.Transparency = 0.4
		end
	end
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function(character: Model)
			p:SetAttribute("Carried", nil)
			local human = character:WaitForChild("Humanoid", 10) :: Humanoid?
			if human then
				human.Died:Once(function()
					S:Drop(p)
				end)
			end
		end)
	end)
	S.kit:Every(0.2, function()
		for _, load in table.clone(loads) do
			local at = load.root.Position
			for name, place in bring do
				if S.rules.takes(place.goal, load.kind.key) and ((place.at - at) * Vector3.new(1, 0.4, 1)).Magnitude <= place.goal.radius then
					-- Who threw it in counts too, for a moment.
					local by = load.by[1] or (if os.clock() - load.free < 4 then load.model:GetAttribute("Last") else nil)
					local who: Player? = if typeof(by) == "number" then Players:GetPlayerByUserId(by) else by :: any
					local all = if #load.by > 0 then table.clone(load.by) else { who }
					for _, p in all do
						if p then
							if #place.goal.gives > 0 then
								S.prizes:Give(p, place.goal.gives, false)
							end
							S.rewards:Count(p, "Delivered", 1)
							S.Delivered:Fire(p, load.kind.key, name)
						end
					end
					if S.feel then
						S.feel:Cue("all", "collect", { at = at })
					end
					if place.goal.keep then
						for _, p in table.clone(load.by) do
							S:Drop(p)
						end
						loads[load.model] = nil
						load.root.Anchored = true
					else
						remove(load)
					end
					break
				end
			end
			if #load.by > 0 then
				load.model:SetAttribute("Last", load.by[1].UserId)
			elseif load.home and not load.gone and (os.clock() - load.free > S.cfg.lost and (at - load.home.Position).Magnitude > 6 or at.Y < -60) then
				-- Forgotten things go home, or the map runs empty.
				remove(load)
			end
		end
	end)
end
return S
