--!strict
local Players = game:GetService("Players")
local S = {} :: any
type Place = { id: string, name: string, at: Vector3, half: Vector3, spawn: boolean, sealed: boolean }
local places: { Place } = {}
local spots: { BasePart? } = {}
local gate: BasePart? = nil
-- When a treasure is back, for each player.
local taken: { [Player]: { [BasePart]: number } } = {}
local rare: { BasePart } = {}
local names = { "", "silver ", "golden " }
-- When somebody found something last.
local found: { [Player]: number } = {}
-- How long somebody has been looking in an area without finding anything.
local looking: { [Player]: { key: string, seconds: number, at: number, aim: Vector3? } } = {}

local function position(p: Player): Vector3?
	local body = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
	return if body and body:IsA("BasePart") then body.Position else nil
end
-- From a driving seat nobody discovers anything.
local function seated(p: Player): boolean
	local human = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	return human ~= nil and human.SeatPart ~= nil
end
local function placeAt(at: Vector3): Place?
	for _, place in places do
		local d = at - place.at
		if math.abs(d.X) <= place.half.X and math.abs(d.Z) <= place.half.Z and d.Y > -6 and d.Y < 24 then
			return place
		end
	end
	return nil
end
local function isOpen(d: any): boolean
	return S.cfg.sealed ~= "" and d.unlocked ~= nil and d.unlocked[S.cfg.sealed] == true
end
local function publish(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	local list = {}
	for i, f in S.cfg.finds do
		if S.rules.found(d, f.name) then
			table.insert(list, tostring(i))
		end
	end
	p:SetAttribute("Secrets", table.concat(list, ","))
	p:SetAttribute("SecretTier", (S.rules.tier(d, S.cfg.finds)))
	if S.cfg.sealed ~= "" then
		p:SetAttribute("Open_" .. S.cfg.sealed, isOpen(d))
	end
end
-- Other parts of a game may keep a place shut for somebody (npc/hunter, npc/foes).
local function shut(p: Player, id: string): boolean
	return p:GetAttribute("Open_" .. id) == false
end
local function guide(p: Player)
	local d, at = S.save:Get(p), position(p)
	if not d or not at then
		return
	end
	local here = placeAt(at)
	local place: Place?, far = nil, math.huge
	local sealed: Place? = nil
	for _, other in places do
		sealed = if other.sealed then other else sealed
		local way = (other.at - at).Magnitude
		if not other.spawn and not other.sealed and not shut(p, other.id) and not (d.visited and d.visited[other.id]) and way < far then
			place, far = other, way
		end
	end
	local tier, have, all = S.rules.tier(d, S.cfg.finds)
	-- What is hidden where one stands comes first, else the nearest thing.
	local find, close: number, inside = nil :: any, math.huge, false
	local thing: BasePart? = nil
	for i, f in S.cfg.finds do
		local spot = spots[i]
		if spot and f.tier == tier and not S.rules.found(d, f.name) then
			local own = here ~= nil and here.id == f.area
			local way = (spot.Position - at).Magnitude + if shut(p, f.area) then 1e6 else 0
			if (own and not inside) or (own == inside and way < close) then
				find, close, inside, thing = f, way, own, spot
			end
		end
	end
	local back = nil
	local soon = math.huge
	for _, part in rare do
		soon = math.min(soon, (taken[p] and taken[p][part] or 0) - os.clock())
		if not taken[p] or not taken[p][part] or taken[p][part] <= os.clock() then
			back = part
			break
		end
	end
	local title, hint, kind = S.rules.goal({
		place = place and place.name,
		hint = find and find.hint,
		inside = inside,
		found = have,
		total = all,
		need = S.cfg.need,
		-- Higher tiers start at nothing again, what opens stays reached.
		enough = S.rules.count(d, S.cfg.finds) >= S.cfg.need,
		sealed = sealed and sealed.name,
		open = isOpen(d),
		-- Beside another main thing the treasure is news only once.
		treasure = back ~= nil and not (S.cfg.share and taken[p] ~= nil),
		back = if back == nil and isOpen(d) and soon < math.huge then soon else nil,
		word = names[tier] .. S.cfg.word,
	})
	local goal: Vector3? = nil
	if kind == "find" and inside then
		local l = looking[p]
		local key = `{find.area} {tier} {have}`
		if not l or l.key ~= key then
			l = { key = key, seconds = 0, at = os.clock(), aim = nil :: Vector3? }
			looking[p] = l
		end
		-- Going away for a moment does not start the search over.
		l.seconds += math.min(1, os.clock() - l.at)
		l.at = os.clock()
		if l.seconds >= S.cfg.patience then
			title = "The arrow helps you now"
			-- It stays with one thing, whatever comes closer on the way.
			l.aim = l.aim or (thing :: BasePart).Position
			goal = l.aim
		end
	end
	if S.cfg.share then
		-- Whoever stands in a fight hears about the fight.
		if type(p:GetAttribute("Led")) == "string" or p:GetAttribute("Busy") then
			return
		end
		-- News first, the other thing one does here the rest of the time.
		-- After a while of something else it is time to search again, unless
		-- somebody is up on a course.
		local rest = os.clock() - (found[p] or 0) > S.cfg.rest and here ~= nil and here.at.Y < 13
		rest = rest or p:GetAttribute("Led") == true
		local mine = not seated(p) and (kind == "place" or kind == "gate" and not isOpen(d) or kind == "find" and (inside or rest) or kind == "treasure")
		if not mine then
			if p:GetAttribute("Led") == true then
				for _, name in { "Led", "Objective", "Hint", "GoalAt" } do
					p:SetAttribute(name, nil)
				end
			end
			return
		end
		p:SetAttribute("Led", true)
	end
	p:SetAttribute("Objective", title)
	p:SetAttribute("Hint", hint)
	if kind == "place" then
		goal = (place :: Place).at
	elseif kind == "gate" then
		goal = gate and gate.Position
	elseif kind == "treasure" then
		goal = back and back.Position
	elseif kind == "find" and not inside then
		-- The way to the area is shown, the thing itself never.
		for _, other in places do
			if find.area == other.id then
				goal = other.at
			end
		end
	end
	p:SetAttribute("GoalAt", goal)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/secrets"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	local signal = ctx.shared["core/signal"]
	S.Found, S.Spotted, S.Opened, S.Short, S.Took, S.Next = signal.new(), signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	local zones = ctx.systems["world/triggers"]
	local map = workspace:WaitForChild("Map")
	local site = ctx.world and ctx.world.site
	for _, r in (if site then ctx.world.rooms else {}) :: { any } do
		local a = r.area
		-- Plots belong to somebody, a stranger does not discover them.
		if a.role ~= "plot" then
			table.insert(places, {
				id = r.id,
				name = r.sign or r.id,
				at = Vector3.new(r.x * site.step, a.height, r.z * site.step),
				half = Vector3.new(a.width / 2, 0, a.depth / 2),
				spawn = r.id == ctx.world.spawn,
				sealed = r.id == cfg.sealed,
			})
		end
	end
	for i, f in cfg.finds do
		local part = map:FindFirstChild(`Find{i}_P0`, true)
		if not part or not part:IsA("BasePart") then
			warn("[world/secrets] Nothing to find for " .. f.name)
			continue
		end
		spots[i] = part
		zones:Prompt(part, "Pick up", function(p: Player)
			local before = 0
			local function mark(d: any): boolean
				before = (S.rules.tier(d, cfg.finds))
				-- What nobody can see yet cannot be taken either.
				return f.tier == before and S.rules.take(d, f.name)
			end
			local ok = if f.coins > 0 then S.money:Grant(p, "Coins", f.coins, mark) else S.save:Update(p, mark)
			if ok then
				found[p] = os.clock()
				-- One at a time, the other thing to do here gets its turn.
				if cfg.share and p:GetAttribute("Led") == true then
					p:SetAttribute("Led", nil)
				end
				publish(p)
				S.Found:Fire(p, f.name, part.Position, S.rules.count(S.save:Get(p), cfg.finds))
				local tier, _, all = S.rules.tier(S.save:Get(p), cfg.finds)
				if tier > before then
					S.Next:Fire(p, names[tier] .. cfg.word, all)
				end
			end
		end, 8, 0.25)
	end
	local vault = if cfg.sealed ~= "" then map:FindFirstChild(cfg.sealed) else nil
	if vault then
		gate = vault:FindFirstChild("Price") :: BasePart
		zones:Prompt(gate, `Open with {cfg.need} {cfg.word}`, function(p: Player)
			local d = S.save:Get(p)
			if not d or isOpen(d) then
				return
			end
			local missing = cfg.need - S.rules.count(d, cfg.finds)
			if missing > 0 then
				S.Short:Fire(p, missing)
			elseif S.save:Update(p, function(draft)
				draft.unlocked = draft.unlocked or {}
				draft.unlocked[cfg.sealed] = true
				return true
			end) then
				publish(p)
				S.Opened:Fire(p)
			end
		end, 12, 0.4)
		for _, part in vault:GetChildren() do
			if part:IsA("BasePart") and part.Name:match("^Rare%d+$") then
				table.insert(rare, part)
				zones:Prompt(part, "Take", function(p: Player)
					local d = S.save:Get(p)
					local mine = taken[p] or {}
					taken[p] = mine
					if not d or not isOpen(d) or (mine[part] or 0) > os.clock() then
						return
					end
					if S.money:Earn(p, "Coins", cfg.treasure) then
						mine[part] = os.clock() + cfg.respawn
						S.Took:Fire(p, cfg.treasure)
						-- Gone for this player only, others still see theirs.
						S.net:Send(p, "treasure", { part = part, seconds = cfg.respawn })
					end
				end, 9, 0.3)
			end
		end
	end
	S.net = ctx.systems["core/net"]
	S.save.Ready:Connect(publish)
	Players.PlayerRemoving:Connect(function(p)
		taken[p], looking[p], found[p] = nil, nil, nil
	end)
end
function S:Start()
	while true do
		task.wait(0.5)
		for _, p in Players:GetPlayers() do
			local at = position(p)
			local here = at and placeAt(at)
			local d = S.save:Get(p)
			if here and d and not seated(p) and not (d.visited and d.visited[here.id]) then
				local function mark(draft: any): boolean
					return S.rules.visit(draft, here.id)
				end
				local coins = if here.spawn then 0 else S.cfg.visit
				local ok = if coins > 0 then S.money:Grant(p, "Coins", coins, mark) else S.save:Update(p, mark)
				if ok and not here.spawn then
					S.Spotted:Fire(p, here.name)
				end
			end
			if S.cfg.lead then
				guide(p)
			end
		end
	end
end
return S
