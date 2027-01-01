--!strict
-- Everybody has a base full of things that earn. They are bought off a belt, or taken
-- out of the bases of others and carried home, if nobody catches the thief.
local Players = game:GetService("Players")
local S = {} :: any
type Base = { at: CFrame, owner: Player?, slots: { [number]: Model }, things: { [number]: string }, lock: number, rest: number, wall: BasePart, button: BasePart, sign: BasePart }
type Loot = { from: Player, key: string, slot: number, model: Model }
local bases: { Base } = {}
local of: { [Player]: Base } = {}
local loot: { [Player]: Loot } = {}
local taken: { [Player]: { [number]: Player } } = {}
local kinds: { [string]: any } = {}
local belt: { { model: Model, kind: any, at: number, gone: boolean } } = {}
local dice = Random.new()
local function list(base: Base): { string }
	local out = {}
	for _, key in base.things do
		table.insert(out, key)
	end
	return out
end
--- What somebody owns in the base, and what it brings each second.
function S:Things(p: Player): ({ string }, number)
	local base = of[p]
	if not base then
		return {}, 0
	end
	local all = list(base)
	return all, S.rules.income(all, kinds, S.effects:Factor(p, "coins"))
end
--- The middle of the base of somebody.
function S:Base(p: Player): CFrame?
	return of[p] and of[p].at
end
--- Seconds the base of somebody stays shut, 0 when it is open.
function S:Locked(p: Player): number
	return if of[p] then math.max(0, of[p].lock - os.clock()) else 0
end
local function sign(base: Base)
	local p = base.owner
	S.labels:Set(base.sign, if p then { title = `{p.DisplayName}`, about = `{S.short((select(2, S:Things(p))))} / s`, height = 5 } else { title = S.cfg.free, height = 5 })
end
local function keep(p: Player)
	local base = of[p]
	if base then
		S.save:Update(p, function(d: any): boolean
			d.base = {}
			for slot, key in base.things do
				d.base[tostring(slot)] = key
			end
			d.baseAt = os.time()
			return true
		end)
	end
end
local function place(base: Base, slot: number, key: string)
	local kind = kinds[key]
	local on: Vector3 = S.rules.stand(slot, S.cfg.stands, S.cfg.size[1], S.cfg.size[3])
	local at = base.at * CFrame.new(on + Vector3.new(0, 1.6, 0))
	local model = S.kit:Make(kind.model, at * CFrame.Angles(0, if slot % 2 == 1 then math.pi / -2 else math.pi / 2, 0), kind.scale, false)
	model.Name = "Thing_" .. key
	model:SetAttribute("Slot", slot)
	base.slots[slot], base.things[slot] = model, key
	local root = model.PrimaryPart :: BasePart
	S.labels:Set(root, { title = kind.name, about = `{S.short(kind.income)} / s`, height = 4, tone = kind.color })
	S.zones:Prompt(root, S.cfg.take, function(p: Player)
		if base.owner == p then
			S:Offer(p, slot)
		else
			local ok, why = S:Steal(p, base.owner, slot)
			if not ok and why then
				S.kit:Say(p, why)
				if S.feel then
					S.feel:Cue(p, "deny", { at = root.Position })
				end
			end
		end
	end, 9, S.cfg.hold)
end
local function room(base: Base): number?
	for i = 1, S.cfg.stands do
		if not base.things[i] then
			return i
		end
	end
	return nil
end
--- Puts a thing into the base of somebody. False when it is full.
function S:Give(p: Player, key: string): boolean
	local base = of[p]
	assert(kinds[key], `There is no thing {key}`)
	local slot = base and room(base)
	if not base or not slot then
		return false
	end
	place(base, slot, key)
	keep(p)
	sign(base)
	S.Got:Fire(p, key)
	return true
end
local function clear(base: Base, slot: number)
	local model = base.slots[slot]
	base.slots[slot], base.things[slot] = nil :: any, nil :: any
	if model then
		model:Destroy()
	end
end
--- Takes a thing out of the base of somebody.
function S:Take(p: Player, slot: number): string?
	local base = of[p]
	local key = base and base.things[slot]
	if not base or not key then
		return nil
	end
	clear(base, slot)
	keep(p)
	sign(base)
	return key
end
--- Asks the owner whether to sell a thing.
function S:Offer(p: Player, slot: number)
	local base = of[p]
	local kind = kinds[base.things[slot] or ""]
	if not kind or (taken[p] and taken[p][slot]) then
		return
	end
	local worth = math.floor(kind.price * S.cfg.back)
	S.card:Show(p, "sell", { place = "bottom", title = `{S.cfg.sell} {kind.name}?`, about = `{S.short(worth)} Coins`, choices = { { key = "yes", text = S.cfg.yes, color = "#4fb85a" }, { key = "no", text = S.cfg.no } }, seconds = 10 }, function(_, key: string): boolean
		S.card:Hide(p, "sell")
		if key == "yes" and kinds[base.things[slot] or ""] == kind and not (taken[p] and taken[p][slot]) then
			S:Take(p, slot)
			S.money:Grant(p, "Coins", worth, function(): boolean
				return true
			end)
			S.Sold:Fire(p, kind.key, worth)
		end
		return true
	end)
end
local function drop(thief: Player, back: boolean)
	local one = loot[thief]
	if not one then
		return
	end
	loot[thief] = nil
	one.model:Destroy()
	thief:SetAttribute("Loot", nil)
	S.effects:Bonus(thief, "loot", nil)
	S.motion:Stop(thief)
	if taken[one.from] then
		taken[one.from][one.slot] = nil
	end
	local base = of[one.from]
	local model = base and base.slots[one.slot]
	if back and model then
		for _, part in model:GetDescendants() do
			if part:IsA("BasePart") then
				part.Transparency = (part:GetAttribute("Was") :: number?) or 0
			end
		end
	end
end
--- Takes a thing out of the base of somebody else and carries it over the head.
function S:Steal(p: Player, owner: Player?, slot: number): (boolean, string?)
	local base = owner and of[owner]
	local root = S.kit:Body(p)
	if not base or not owner or owner == p or not root or not base.things[slot] or not of[p] then
		return false, nil
	end
	if S:Locked(owner) > 0 then
		return false, S.cfg.shut
	elseif loot[p] then
		return false, S.cfg.hands
	elseif taken[owner][slot] then
		return false, S.cfg.gone
	elseif not room(of[p]) then
		return false, S.cfg.full
	elseif not S.Allowed(p, owner) then
		return false, S.cfg.shut
	end
	local key = base.things[slot]
	local model = S.models:Make(kinds[key].model, { scale = kinds[key].scale * 0.8, loose = true })
	model.Name = "Loot"
	model:PivotTo(root.CFrame * CFrame.new(0, 2.6, 0))
	local weld = Instance.new("WeldConstraint")
	weld.Part0, weld.Part1 = root, model.PrimaryPart
	weld.Parent = model.PrimaryPart
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored, part.CanCollide, part.CanQuery, part.Massless = false, false, false, true
		end
	end
	model.Parent = S.kit.folder
	-- Its place stays, half seen: the owner sees what is missing, and it may come back.
	for _, part in base.slots[slot]:GetDescendants() do
		if part:IsA("BasePart") then
			part:SetAttribute("Was", part.Transparency)
			part.Transparency = 0.75
		end
	end
	loot[p] = { from = owner, key = key, slot = slot, model = model }
	taken[owner][slot] = p
	p:SetAttribute("Loot", key)
	S.effects:Bonus(p, "loot", { speed = S.cfg.slow })
	S.motion:Play(p, "lift")
	S.kit:Say(owner, `{p.DisplayName} {S.cfg.alarm} {kinds[key].name}`, "alert")
	if S.feel then
		S.feel:Cue(owner, "alert", {})
	end
	S.Stolen:Fire(p, owner, key)
	return true, nil
end
--- Replace it: who may steal from whom, like not from beginners or friends.
function S.Allowed(_thief: Player, _owner: Player): boolean
	return true
end
--- Shuts the base of somebody for a while. False while it rests.
function S:Lock(p: Player): boolean
	local base = of[p]
	if not base or os.clock() < base.rest then
		return false
	end
	base.lock = os.clock() + S.cfg.lock
	base.rest = base.lock + S.cfg.rest
	base.wall.CanCollide, base.wall.Transparency = true, 0.45
	S.kit:Say(p, S.cfg.locked)
	task.delay(S.cfg.lock, function()
		if os.clock() >= base.lock then
			base.wall.CanCollide, base.wall.Transparency = false, 1
		end
	end)
	return true
end
local function move(p: Player)
	local base: Base? = nil
	for _, one in bases do
		if not base and not one.owner then
			base = one
		end
	end
	if not base then
		S.kit:Say(p, S.cfg.none)
		return
	end
	base.owner, of[p], taken[p] = p, base, {}
	local d = S.save:Get(p)
	for i, key in d.base or S.cfg.start do
		local slot = tonumber(i) :: number
		if kinds[key] and slot <= S.cfg.stands then
			place(base, slot, key)
		end
	end
	local _, income = S:Things(p)
	local n = if d.baseAt then S.rules.away(income, os.time() - d.baseAt, S.cfg.hours, S.cfg.share) else 0
	if n > 0 then
		S.money:Earn(p, "Coins", n)
		S.kit:Say(p, `{S.cfg.meanwhile} {S.short(n)}`, "chapter")
	end
	keep(p)
	sign(base)
	p:SetAttribute("Base", table.find(bases, base))
	local root = S.kit:Body(p)
	if root and S.cfg.home then
		S.kit:Put(p, base.at * CFrame.new(0, 3.5, S.cfg.size[3] / 2 - 4))
	end
end
local function offer()
	local kind = S.pick(S.cfg.kinds, function(one: any): number
		return one.weight
	end, dice:NextNumber())
	if not kind then
		return
	end
	local from = S.kit:Spot(S.cfg.belt)
	local model = S.kit:Make(kind.model, from * CFrame.new(0, 1, 0), kind.scale, false)
	model.Name = "Offer_" .. kind.key
	local one = { model = model, kind = kind, at = os.clock(), gone = false }
	table.insert(belt, one)
	local root = model.PrimaryPart :: BasePart
	S.labels:Set(root, { title = kind.name, about = `{S.short(kind.price)} Coins, {S.short(kind.income)} / s`, height = 4, tone = kind.color })
	S.zones:Prompt(root, S.cfg.buy, function(p: Player)
		if one.gone or not of[p] then
			return
		end
		if not room(of[p]) then
			S.kit:Say(p, S.cfg.full)
			return
		end
		local ok = kind.price == 0 or S.money:Buy(p, "Coins", kind.price, function(): boolean
			return true
		end)
		if not ok then
			S.kit:Say(p, S.cfg.poor)
			if S.feel then
				S.feel:Cue(p, "deny", { at = root.Position })
			end
			return
		end
		one.gone = true
		model:Destroy()
		S:Give(p, kind.key)
		if S.feel then
			S.feel:Cue(p, "reward", {})
		end
	end, 10, 0)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/bases"]
	S.pick = ctx.shared["core/kit"].pick
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.targets = ctx.systems["core/targets"]
	S.models = ctx.systems["world/models"]
	S.zones = ctx.systems["world/triggers"]
	S.labels = ctx.systems["ui/labels"]
	S.card = ctx.systems["ui/card"]
	S.motion = ctx.systems["player/motion"]
	S.rewards = ctx.systems["economy/rewards"]
	S.feel = ctx.systems["fx/feel"]
	S.short = ctx.shared["core/kit"].short
	local signal = ctx.shared["core/signal"]
	S.Got, S.Stolen, S.Delivered, S.Caught, S.Sold = signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	S.Blocked = {}
	for _, kind in cfg.kinds do
		kinds[kind.key] = kind
	end
	S.save.Ready:Connect(move)
	Players.PlayerRemoving:Connect(function(p)
		drop(p, true)
		for thief, one in table.clone(loot) do
			if one.from == p then
				-- The owner has gone with everything that was not yet carried home.
				drop(thief, false)
			end
		end
		local base = of[p]
		if base then
			keep(p)
			for slot in table.clone(base.things) do
				clear(base, slot)
			end
			base.owner, base.lock, base.rest = nil, 0, 0
			base.wall.CanCollide, base.wall.Transparency = false, 1
			of[p], taken[p] = nil, nil
			sign(base)
		end
	end)
end
function S:Start()
	S.targets.Hurted:Connect(function(who: any, _amount: number, by: any)
		local one = loot[who]
		if one then
			S.Caught:Fire(by, who, one.key)
			S.kit:Say(who, S.cfg.lost)
			if typeof(by) == "Instance" and (by :: any):IsA("Player") then
				S.rewards:Count(by, "ThievesCaught", 1)
			end
			drop(who, true)
		end
	end)
	-- A thief on the way home may be hit by anybody, also where nobody else may.
	table.insert(S.targets.Rules, 1, function(_by: any, who: any): boolean?
		return if loot[who] then true else nil
	end)
	local w, h, l = S.cfg.size[1], S.cfg.size[2], S.cfg.size[3]
	for i, name in string.split(S.cfg.spots, " ") do
		local spot = S.kit:Spot(name)
		local middle = if S.cfg.belt ~= "" then S.kit:Spot(S.cfg.belt).Position else Vector3.zero
		local at = CFrame.lookAt(spot.Position, Vector3.new(middle.X, spot.Y, middle.Z)) * CFrame.Angles(0, math.pi, 0)
		local tone = Color3.fromHex(S.cfg.color)
		local floor = S.kit:Part("Base" .. i, Vector3.new(w, 0.4, l), at * CFrame.new(0, 0.2, 0), tone)
		floor.CanCollide = true
		for k, wall in { { 0, l / 2, w, 1 }, { -w / 2, 0, 1, l }, { w / 2, 0, 1, l } } do
			local part = S.kit:Part("Wall" .. k, Vector3.new(wall[3], h * 0.45, wall[4]), at * CFrame.new(wall[1], h * 0.225, wall[2]), tone:Lerp(Color3.new(), 0.3))
			part.CanCollide = true
		end
		for k = 1, S.cfg.stands do
			local on: Vector3 = S.rules.stand(k, S.cfg.stands, w, l)
			local stand = S.kit:Part("Stand", Vector3.new(4, 1.2, 4), at * CFrame.new(on + Vector3.new(0, 1, 0)), tone:Lerp(Color3.new(1, 1, 1), 0.45))
			stand.CanCollide = true
		end
		local gate = S.kit:Part("Shield" .. i, Vector3.new(w, h, 0.6), at * CFrame.new(0, h / 2, -l / 2), Color3.fromHex("#4fc3ff"))
		gate.Transparency = 1
		gate.Material = Enum.Material.ForceField
		local button = S.kit:Part("Lock" .. i, Vector3.new(3, 0.5, 3), at * CFrame.new(0, 0.6, -l / 2 + 4), Color3.fromHex("#4fc3ff"))
		local plate = S.kit:Part("Sign" .. i, Vector3.new(6, 2, 0.4), at * CFrame.new(0, h * 0.55, l / 2), tone:Lerp(Color3.new(1, 1, 1), 0.7))
		local base: Base = { at = at, owner = nil, slots = {}, things = {}, lock = 0, rest = 0, wall = gate, button = button, sign = plate }
		table.insert(bases, base)
		-- A sign or a shop in the middle of it would catch whoever comes home.
		for _, one in workspace:WaitForChild("Map"):GetDescendants() do
			if one:IsA("BasePart") and one.CanCollide and one.Position.Y + one.Size.Y / 2 > at.Y + 1.5 then
				local there = at:PointToObjectSpace(one.Position)
				if math.abs(there.X) < w / 2 and math.abs(there.Z) < l / 2 and there.Y < 12 then
					S.Blocked[name] = one.Name
				end
			end
		end
		if S.Blocked[name] then
			warn(`[economy/bases] {S.Blocked[name]} of the map stands in the base at {name}, move the spot`)
		end
		S.labels:Set(button, { title = S.cfg.lockName, height = 3 })
		S.zones:Prompt(button, S.cfg.lockName, function(p: Player)
			if of[p] ~= base then
				return
			end
			if not S:Lock(p) then
				S.kit:Say(p, `{S.cfg.resting} {math.ceil(base.rest - os.clock())} s`)
			end
		end, 9, 0)
		sign(base)
	end
	for _, p in Players:GetPlayers() do
		if S.save:Get(p) and not of[p] then
			move(p)
		end
	end
	S.kit:Every(1, function()
		for p in of do
			local _, income = S:Things(p)
			if income > 0 then
				S.money:Earn(p, "Coins", income)
			end
		end
	end)
	S.kit:Every(0.2, function()
		for thief, one in table.clone(loot) do
			local root, mine = S.kit:Body(thief), of[thief]
			if not root or not mine then
				drop(thief, true)
				continue
			end
			local here = mine.at:PointToObjectSpace(root.Position)
			if math.abs(here.X) < w / 2 and math.abs(here.Z) < l / 2 and math.abs(here.Y) < h then
				local key, owner = one.key, one.from
				drop(thief, false)
				-- First it leaves the old base, then it is in the new one: never twice.
				if S:Take(owner, one.slot) == key then
					S:Give(thief, key)
					S.rewards:Count(thief, "Stolen", 1)
					if S.feel then
						S.feel:Cue(thief, "reward", {})
					end
					S.Delivered:Fire(thief, owner, key)
				end
			end
		end
		if S.cfg.belt ~= "" then
			local from, to = S.kit:Spot(S.cfg.belt).Position, S.kit:Spot(S.cfg.beltEnd).Position
			local way = to - from
			local seconds = way.Magnitude / S.cfg.pace
			for i = #belt, 1, -1 do
				local one = belt[i]
				local share = (os.clock() - one.at) / seconds
				if one.gone or share >= 1 then
					one.gone = true
					one.model:Destroy()
					table.remove(belt, i)
				else
					one.model:PivotTo(CFrame.lookAt(from + way * share + Vector3.new(0, 1, 0), to + Vector3.new(0, 1, 0)))
				end
			end
		end
	end)
	if S.cfg.belt ~= "" then
		S.kit:Every(S.cfg.each, offer)
	end
end
return S
