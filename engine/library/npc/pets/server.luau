--!strict
-- Pets that come out of eggs, follow, help, grow and become one of the next tier.
local S = {} :: any
local kinds: { [string]: any } = {}
local eggs: { [string]: any } = {}
local along: { [Player]: { any } } = {}
local dice = Random.new()
function S:List(p: Player): any
	local d = S.save:Get(p)
	return if d and d.pets then d.pets else { list = {}, on = {}, made = 0 }
end
local function following(pets: any): { string }
	local out = {}
	for id in pets.on do
		if pets.list[id] and kinds[pets.list[id].kind] then
			table.insert(out, id)
		end
	end
	table.sort(out)
	return out
end
local function name(one: any): string
	local tier = S.cfg.tiers[one.tier - 1]
	return if tier then `{tier} {kinds[one.kind].name}` else kinds[one.kind].name
end
-- The bodies and the bonus are made again from what is saved.
local function bring(p: Player)
	for _, pet in along[p] or {} do
		S.walk:Remove(pet.w)
	end
	along[p] = {}
	local pets = S:List(p)
	local root = S.kit:Body(p)
	local stats = {}
	for _, id in following(pets) do
		local one = pets.list[id]
		local k = kinds[one.kind]
		table.insert(stats, { stats = k.stats, level = one.level, tier = one.tier })
		if root then
			local w = S.walk:Add({ model = k.model, limbs = k.limbs, at = root.Position, speed = 20, scale = k.scale * (1 + 0.15 * (one.tier - 1)), fly = k.fly, name = k.name })
			S.labels:Set(w.core, { title = name(one), about = `{S.cfg.level} {one.level}`, tone = k.color })
			table.insert(along[p], { w = w, id = id, kind = k, one = one, ready = 0 })
		end
	end
	S.effects:Bonus(p, "pets", S.rules.total(S.cfg, stats))
end
local function words(stats: any, strong: number): string
	local out = {}
	for _, key in { "coins", "luck", "speed", "jump", "damage", "health" } do
		local v = stats[key]
		if v and v ~= 1 then
			table.insert(out, `+{math.round((v - 1) * strong * 100)} % {S.cfg[key .. "Word"]}`)
		end
	end
	return table.concat(out, ", ")
end
local function show(p: Player)
	local pets = S:List(p)
	local rows = {}
	for id, one in pets.list do
		local k = kinds[one.kind]
		if not k then
			continue
		end
		local on = pets.on[id] == true
		local acts = { { key = "on", text = if on then S.cfg.rest else S.cfg.follow, main = not on } } :: { any }
		if one.tier <= #S.cfg.tiers then
			local same = S.rules.same(pets.list, id, S.cfg.combine)
			table.insert(acts, { key = "combine", text = S.cfg.combineWord, title = `{S.cfg.tiers[one.tier]} {k.name}`, about = `{S.cfg.combine} {S.cfg.same}`, icon = "star", main = same ~= nil, off = same == nil })
		end
		table.insert(acts, { key = "free", text = S.cfg.free, title = S.cfg.free, about = S.cfg.gone, icon = "heart", main = false })
		local helps = words(k.stats, S.rules.strength(S.cfg, one.level, one.tier))
		table.insert(rows, { key = id, title = `{name(one)}`, about = `{S.cfg.level} {one.level}{if helps ~= "" then ", " .. helps else ""}`, icon = k.icon, color = k.color, acts = acts, on = on, power = S.rules.strength(S.cfg, one.level, one.tier) * k.worth })
	end
	table.sort(rows, function(a: any, b: any): boolean
		if a.on ~= b.on then
			return a.on
		end
		return if a.power == b.power then a.key < b.key else a.power > b.power
	end)
	S.shelf:Fill(p, "Pets", rows)
end
local function again(p: Player)
	bring(p)
	show(p)
end
local function count(list: any): number
	local n = 0
	for _ in list do
		n += 1
	end
	return n
end
local function put(d: any, key: string, tier: number): string?
	d.pets = d.pets or { list = {}, on = {}, made = 0 }
	if count(d.pets.list) >= S.cfg.bag then
		return nil
	end
	d.pets.made += 1
	local id = "p" .. d.pets.made
	d.pets.list[id] = { kind = key, level = 1, tier = tier, have = 0 }
	-- While there is room it comes along at once.
	if count(d.pets.on) < S.cfg.along then
		d.pets.on[id] = true
	end
	return id
end
--- A pet for somebody. Returns its id, nil when there is no room.
function S:Give(p: Player, key: string, tier: number?): string?
	assert(kinds[key], "There is no pet " .. key)
	local id: string? = nil
	local ok = S.save:Update(p, function(d: any): boolean
		id = put(d, key, tier or 1)
		return id ~= nil
	end)
	if ok then
		again(p)
		S.Got:Fire(p, key, id)
		S.rewards:Count(p, "Pets", 1)
	end
	return if ok then id else nil
end
--- Comes along or stays at home. Returns false when enough are along.
function S:Follow(p: Player, id: string): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		if not d.pets or not d.pets.list[id] then
			return false
		end
		if d.pets.on[id] then
			d.pets.on[id] = nil
			return true
		end
		if count(d.pets.on) >= S.cfg.along then
			return false
		end
		d.pets.on[id] = true
		return true
	end)
	if ok then
		again(p)
	else
		S.kit:Say(p, S.cfg.enough)
	end
	return ok
end
--- Several of the same become one of the next tier.
function S:Combine(p: Player, id: string): boolean
	local key, tier = "", 0
	local ok = S.save:Update(p, function(d: any): boolean
		local one = d.pets and d.pets.list[id]
		local same = if one and one.tier <= #S.cfg.tiers then S.rules.same(d.pets.list, id, S.cfg.combine) else nil
		if not same then
			return false
		end
		for _, other in same do
			if other ~= id then
				d.pets.list[other], d.pets.on[other] = nil, nil
			end
		end
		one.tier += 1
		key, tier = one.kind, one.tier
		return true
	end)
	if ok then
		again(p)
		S.kit:Say(p, `{S.cfg.tiers[tier - 1]} {kinds[key].name}!`, "reward")
		S.Combined:Fire(p, key, tier, id)
	end
	return ok
end
--- Lets one go for good.
function S:Free(p: Player, id: string): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		if not d.pets or not d.pets.list[id] then
			return false
		end
		d.pets.list[id], d.pets.on[id] = nil, nil
		return true
	end)
	if ok then
		again(p)
	end
	return ok
end
--- Experience for all that are along.
function S:Grow(p: Player, n: number)
	local up = {}
	S.save:Update(p, function(d: any): boolean
		if not d.pets then
			return false
		end
		for _, id in following(d.pets) do
			local one = d.pets.list[id]
			local level, have = S.rules.grow(S.cfg, one.level, one.have, n)
			if level > one.level then
				table.insert(up, { kind = one.kind, level = level })
			end
			one.level, one.have = level, have
		end
		return true
	end)
	for _, one in up do
		S.Grown:Fire(p, one.kind, one.level)
		S.kit:Say(p, `{kinds[one.kind].name}: {S.cfg.level} {one.level}`)
	end
	if #up > 0 then
		again(p)
	end
end
--- What is in an egg for somebody, and how likely with their luck.
function S:Odds(p: Player, key: string): { any }
	return S.rules.odds(eggs[key].pets, S.effects:Factor(p, "luck"))
end
--- Buys and opens an egg. Returns the kind that came out.
function S:Hatch(p: Player, key: string): string?
	local egg = eggs[key]
	if not egg then
		return nil
	end
	if count(S:List(p).list) >= S.cfg.bag then
		S.kit:Say(p, S.cfg.full)
		return nil
	end
	local odds = S:Odds(p, key)
	local drawn = S.pick(odds, function(one: any): number
		return one.weight
	end, dice:NextNumber())
	local id: string? = nil
	local ok = S.money:Buy(p, egg.currency, egg.price, function(d: any): boolean
		id = put(d, drawn.pet, 1)
		return id ~= nil
	end)
	if not ok or not id then
		return nil
	end
	again(p)
	local k = kinds[drawn.pet]
	S.card:Show(p, "pet", { place = "middle", title = `{k.name}!`, about = `{k.rarity}, {S.rules.percent(drawn.share)}`, seconds = 3, close = true })
	S.Hatched:Fire(p, drawn.pet, key, id, drawn.share)
	S.Got:Fire(p, drawn.pet, id)
	S.rewards:Count(p, "Pets", 1)
	return drawn.pet
end
-- Whoever stands at an egg reads first what can come out.
local function ask(p: Player, key: string)
	local egg = eggs[key]
	local rows = {}
	for _, one in S:Odds(p, key) do
		table.insert(rows, { text = kinds[one.pet].name, value = S.rules.percent(one.share) })
	end
	S.card:Show(p, "egg", { place = "middle", title = egg.name, rows = rows, choices = { { key = "open", text = `{S.cfg.open} ({S.short(egg.price)})`, icon = "coin" } }, close = true }, function(who: Player, choice: string): boolean
		local near = (S.kit:Body(who) :: any)
		if choice ~= "open" or not near or (near.Position - egg.at).Magnitude > 18 then
			S.card:Hide(who, "egg")
			return false
		end
		S.card:Hide(who, "egg")
		return S:Hatch(who, key) ~= nil
	end)
end
--- The bodies that follow somebody: {w, id, kind, one}.
function S:Along(p: Player): { any }
	return along[p] or {}
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/pets"]
	S.pick = ctx.shared["core/kit"].pick
	S.short = ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.walk = ctx.systems["npc/walkers"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.targets = ctx.systems["core/targets"]
	S.rewards = ctx.systems["economy/rewards"]
	S.labels = ctx.systems["ui/labels"]
	S.card = ctx.systems["ui/card"]
	S.shelf = ctx.systems["ui/shelf"]
	S.triggers = ctx.systems["world/triggers"]
	S.prizes = ctx.systems["economy/prizes"]
	local signal = ctx.shared["core/signal"]
	S.Got, S.Hatched, S.Combined, S.Grown = signal.new(), signal.new(), signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
		k.worth = 1
		for _, v in k.stats do
			k.worth *= math.max(v, 0.1)
		end
	end
	for _, egg in cfg.eggs do
		for _, one in egg.pets do
			assert(kinds[one.pet], `The egg {egg.key} holds an unknown pet {one.pet}`)
		end
		eggs[egg.key] = egg
	end
	S.prizes:Kind("pet", function(p: Player, key: string): boolean
		return kinds[key] ~= nil and S:Give(p, key) ~= nil
	end)
	S.rewards:Track("Pets")
	S.shelf:Window("Pets", { label = cfg.label, icon = cfg.icon, order = cfg.order, empty = cfg.empty }, function(p: Player, id: string, act: string): any
		if act == "on" then
			return S:Follow(p, id)
		elseif act == "combine" then
			return S:Combine(p, id)
		end
		return S:Free(p, id)
	end)
end
local function follow(p: Player)
	local root = S.kit:Body(p)
	local mine = along[p] or {}
	if not root then
		return
	end
	for i, pet in mine do
		local w = pet.w
		if pet.busy and os.clock() < pet.busy then
			continue
		end
		local goal = root.Position + root.CFrame.Rotation * S.rules.place(i, #mine, S.cfg.gap)
		-- No place for it there, like inside of a wall: it comes close instead.
		if math.abs(S.kit:Ground(goal).Y - root.Position.Y) > 8 then
			goal = root.Position
		end
		local way = ((goal - w.at) * Vector3.new(1, 0, 1)).Magnitude
		if way > 70 or math.abs(root.Position.Y - w.at.Y) > 15 then
			S.walk:Put(w, goal)
		elseif way > 1.5 then
			-- Faster the further it is behind, so nobody waits for it.
			w.speed = math.max(10, way * 3)
			S.walk:Along(w, { goal })
		end
	end
end
-- What its owner hits, pets with a bite help with.
local function help(p: Player, who: any)
	local at = S.targets:At(who)
	for _, pet in along[p] or {} do
		if pet.kind.bite > 0 and at and os.clock() >= pet.ready and S.targets:Alive(who) and (at - pet.w.at).Magnitude < 60 then
			pet.ready = os.clock() + pet.kind.rate
			pet.busy = os.clock() + 1
			pet.w.speed = math.max(24, (at - pet.w.at).Magnitude * 2)
			S.walk:Go(pet.w, at, 3, function()
				S.walk:Act(pet.w, "recover", 0.3)
				if S.targets:Alive(who) and p.Parent then
					S.targets:Hurt(who, pet.kind.bite * S.rules.strength(S.cfg, pet.one.level, pet.one.tier), { by = p, kind = "pet" })
				end
			end)
		end
	end
end
function S:Start()
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			task.wait(0.3)
			bring(p)
		end)
		task.spawn(function()
			while p.Parent and not S.save:Get(p) do
				task.wait(0.2)
			end
			if not p.Parent then
				return
			end
			for _, key in if next(S:List(p).list) == nil and S:List(p).made == 0 then S.cfg.start else {} do
				S:Give(p, key)
			end
			again(p)
		end)
	end)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		for _, pet in along[p] or {} do
			S.walk:Remove(pet.w)
		end
		along[p] = nil
	end)
	S.targets.Hurted:Connect(function(who: any, _n: number, by: any, how: string)
		if how ~= "pet" and along[by] and who ~= by then
			help(by, who)
		end
	end)
	for key, egg in eggs do
		local spot = S.kit:Spot(egg.spot)
		egg.at = spot.Position
		S.kit:Make(egg.model, spot, egg.scale, true)
		local plate = S.kit:Part("Egg" .. key, Vector3.new(2, 2, 2), spot * CFrame.new(0, 3, -2), Color3.new(1, 1, 1))
		plate.Transparency = 1
		plate.CanCollide = false
		S.labels:Set(plate, { title = egg.name, about = S.short(egg.price), tone = egg.color, height = 4 })
		S.triggers:Prompt(plate, S.cfg.look, function(p: Player)
			ask(p, key)
		end, 12, 0)
	end
	S.kit:Every(0.25, function()
		for p in along do
			follow(p)
		end
	end)
	S.kit:Every(20, function()
		for p in along do
			if S.cfg.walk > 0 and #along[p] > 0 then
				S:Grow(p, S.cfg.walk / 3)
			end
		end
	end)
end
return S
