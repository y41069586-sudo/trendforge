--!strict
local S = {} :: any
local kinds: { [string]: any } = {}
local rarities: { [string]: any } = {}
local dice = Random.new()
local function stats(one: any): { [string]: number }
	return S.rules.stats(kinds[one.kind], rarities[one.rarity] or S.cfg.rarities[1], one.roll, one.level, S.cfg)
end
-- Puts on the body what the profile says.
local function dress(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	local gear = d.gear or { list = {}, on = {} }
	local list = {}
	local wears: { [string]: any } = {}
	for slot, id in gear.on do
		local one = gear.list[id]
		if one and kinds[one.kind] then
			table.insert(list, stats(one))
			wears[slot] = kinds[one.kind]
		end
	end
	S.effects:Bonus(p, "gear", S.rules.total(list))
	for _, slot in S.cfg.slots do
		local k = wears[slot.key]
		-- What is held in the hand belongs to the weapon that is drawn.
		S.kit:Wear(p, "Gear" .. slot.key, if k and k.model ~= "" and slot.on ~= "none" then k.model else nil, if slot.on == "none" then "body" else slot.on)
		if k and k.gives ~= "" then
			S.prizes:Give(p, { { kind = k.givesKind, key = k.gives, amount = 1 } }, false)
		end
	end
	S.net:Send(p, "gear", gear)
end
--- The stats a player has from all worn pieces.
function S:Stats(p: Player): { [string]: number }
	local d = S.save:Get(p)
	local list = {}
	for _, id in if d and d.gear then d.gear.on else {} do
		table.insert(list, stats(d.gear.list[id]))
	end
	return S.rules.total(list)
end
function S:List(p: Player): any
	local d = S.save:Get(p)
	return if d and d.gear then d.gear else { list = {}, on = {} }
end
--- A new piece, rolled. rarity can be named, otherwise it is drawn. Returns its id, or nil when the bag is full.
function S:Give(p: Player, key: string, rarity: string?): string?
	local kind = kinds[key]
	assert(kind, "There is no gear " .. key)
	local luck = S.effects:Factor(p, "luck")
	local drawn = rarity or S.pick(S.cfg.rarities, function(r: any): number
		return r.weight * (if r.factor > 1 then luck else 1)
	end, dice:NextNumber()).key
	local id: string? = nil
	S.save:Update(p, function(d: any): boolean
		d.gear = d.gear or { list = {}, on = {}, made = 0 }
		local n = 0
		for _ in d.gear.list do
			n += 1
		end
		if n >= S.cfg.bag then
			return false
		end
		d.gear.made += 1
		id = "g" .. d.gear.made
		d.gear.list[id :: string] = { kind = key, rarity = drawn, roll = dice:NextNumber(), level = 1 }
		-- An empty place is filled at once, nobody has to look for that.
		if not d.gear.on[kind.slot] then
			d.gear.on[kind.slot] = id
		end
		return true
	end)
	if id then
		dress(p)
		S.Got:Fire(p, key, drawn, id)
	end
	return id
end
--- Puts a piece on, or off when it is already worn.
function S:Equip(p: Player, id: string): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		local one = d.gear and d.gear.list[id]
		if not one or not kinds[one.kind] then
			return false
		end
		local slot = kinds[one.kind].slot
		d.gear.on[slot] = if d.gear.on[slot] == id then nil else id
		return true
	end)
	if ok then
		dress(p)
		S.Worn:Fire(p, id)
	end
	return ok
end
function S:Upgrade(p: Player, id: string): boolean
	local one = S:List(p).list[id]
	if not one or one.level >= S.cfg.levels then
		return false
	end
	local level = one.level
	local ok = S.money:Buy(p, "Coins", S.rules.price(S.cfg, rarities[one.rarity], level), function(d: any): boolean
		local now = d.gear.list[id]
		if not now or now.level ~= level then
			return false
		end
		now.level += 1
		return true
	end)
	if ok then
		dress(p)
		S.Upgraded:Fire(p, id, level + 1)
	end
	return ok
end
function S:Sell(p: Player, id: string): boolean
	local one = S:List(p).list[id]
	if not one then
		return false
	end
	local worth = math.max(1, math.floor(S.rules.price(S.cfg, rarities[one.rarity], one.level) * S.cfg.back))
	local ok = S.money:Grant(p, "Coins", worth, function(d: any): boolean
		if not d.gear.list[id] then
			return false
		end
		d.gear.list[id] = nil
		for slot, on in d.gear.on do
			if on == id then
				d.gear.on[slot] = nil
			end
		end
		return true
	end)
	if ok then
		dress(p)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/gear"]
	S.pick = ctx.shared["core/kit"].pick
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.prizes = ctx.systems["economy/prizes"]
	local signal = ctx.shared["core/signal"]
	S.Got, S.Worn, S.Upgraded = signal.new(), signal.new(), signal.new()
	local slots = {}
	for _, slot in cfg.slots do
		slots[slot.key] = slot
	end
	for _, k in cfg.kinds do
		assert(slots[k.slot], `The gear {k.key} needs the slot {k.slot}`)
		kinds[k.key] = k
	end
	for _, r in cfg.rarities do
		rarities[r.key] = r
	end
	S.prizes:Kind("gear", function(p: Player, key: string, _n: number): boolean
		return S:Give(p, key) ~= nil
	end)
	local id = { kind = "string", max = 12 }
	S.net:Bind("gearon", { id = id }, function(p: Player, d: any)
		return S:Equip(p, d.id)
	end)
	S.net:Bind("gearup", { id = id }, function(p: Player, d: any)
		return S:Upgrade(p, d.id)
	end)
	S.net:Bind("gearsell", { id = id }, function(p: Player, d: any)
		return S:Sell(p, d.id)
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		if d and not d.gear then
			for _, k in cfg.kinds do
				if k.start then
					S:Give(p, k.key, cfg.rarities[1].key)
				end
			end
		end
		dress(p)
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			task.wait(0.2)
			dress(p)
		end)
	end)
end
return S
