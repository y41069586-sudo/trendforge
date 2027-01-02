--!strict
-- Guests come in, want something, wait for it and go again, happy or not.
local Players = game:GetService("Players")
local S = {} :: any
type Guest = { id: number, shop: string, kind: any, wants: { any }, place: string, w: any, state: string, since: number, patience: number, prompt: any, asked: number, worth: number }
type Shop = { cfg: any, open: boolean, owner: Player?, door: CFrame, seats: { [string]: Guest | boolean }, at: { [string]: CFrame }, next: number, rating: number, guests: { Guest } }
local shops: { [string]: Shop } = {}
local things: { [string]: any } = {}
local dice = Random.new()
local made = 0
local function roll(): number
	return dice:NextNumber()
end
local function shopOf(key: string): Shop
	return assert(shops[key], "There is no shop " .. key)
end
local function tell(g: Guest)
	local first = g.wants[1]
	g.w.model:SetAttribute("Wish", if first and things[first.key] then things[first.key].model else nil)
	g.w.model:SetAttribute("Many", #g.wants)
end
local function words(g: Guest): string
	local out = {}
	for _, one in g.wants do
		table.insert(out, if things[one.key] then things[one.key].name else one.key)
	end
	return table.concat(out, ", ")
end
local function leave(g: Guest, why: string)
	local shop = shopOf(g.shop)
	if g.state == "goes" then
		return
	end
	g.state = "goes"
	shop.seats[g.place] = nil :: any
	g.w.model:SetAttribute("Wish", nil)
	g.w.model:SetAttribute("Mood", if why == "served" then "happy" elseif why == "angry" then "angry" else nil)
	if g.prompt then
		g.prompt.Enabled = false
	end
	if why == "angry" then
		shop.rating = S.rules.rating(shop.rating, 0)
		if shop.owner then
			S.kit:Say(shop.owner, S.cfg.angry)
		end
	end
	S.Left:Fire(g, why)
	S.walk:Go(g.w, shop.door.Position, 1.5, function()
		local at = table.find(shop.guests, g)
		if at then
			table.remove(shop.guests, at)
		end
		S.walk:Remove(g.w)
	end)
end
local function paid(g: Guest, p: Player)
	local share = math.clamp(1 - (os.clock() - g.since) / g.patience, 0, 1)
	local shop = shopOf(g.shop)
	shop.rating = S.rules.rating(shop.rating, math.max(share, 0.01))
	S.money:Earn(p, "Coins", S.rules.pay(g.worth, g.kind.pay, S.cfg.tip, share))
	S.rewards:Count(p, "Served", 1)
	S.Served:Fire(p, g, share)
	leave(g, "served")
end
--- Brings a guest something. key is what was brought, nil takes what it wants out of the bag.
function S:Serve(p: Player, g: Guest, key: string?): boolean
	local shop = shopOf(g.shop)
	if g.state ~= "waits" then
		return false
	end
	if shop.cfg.own and shop.owner ~= p then
		S.kit:Say(p, S.cfg.others)
		return false
	end
	local given = nil
	if key then
		for i, one in g.wants do
			given = if one.key == key then i else given
		end
	else
		S.save:Update(p, function(d: any): boolean
			for i, one in g.wants do
				local has = d.items and d.items[one.key] or 0
				if has >= one.amount then
					d.items[one.key] = if has > one.amount then has - one.amount else nil
					given = i
					return true
				end
			end
			return false
		end)
	end
	if not given then
		S.kit:Say(p, (S.cfg.missing:gsub("{wish}", (words(g):gsub("%%", "%%%%")))))
		return false
	end
	table.remove(g.wants, given)
	if #g.wants == 0 then
		paid(g, p)
	else
		-- Part of it came, that makes the rest easier to wait for.
		g.since = math.min(os.clock(), g.since + g.patience * 0.3)
		tell(g)
	end
	return true
end
--- Changes what somebody wants: a list of {key, amount}.
function S:Wish(g: Guest, list: { any })
	g.wants = list
	tell(g)
end
--- Lets one come now, when a place is free.
function S:Come(key: string, kindKey: string?): Guest?
	local shop = shopOf(key)
	local free = {}
	for name in shop.at do
		if not shop.seats[name] then
			table.insert(free, name)
		end
	end
	if #free == 0 or #S.cfg.kinds == 0 then
		return nil
	end
	table.sort(free)
	local kind = nil
	for _, one in S.cfg.kinds do
		kind = if one.key == kindKey then one else kind
	end
	kind = kind or S.pick(S.cfg.kinds, function(one: any): number
		return one.weight
	end, roll())
	if not kind then
		return nil
	end
	local place = free[1 + math.floor(roll() * #free * 0.999)]
	made += 1
	local w = S.walk:Add({ model = kind.model, limbs = kind.limbs, at = shop.door.Position, speed = kind.speed, scale = kind.scale, name = kind.name })
	local wants = S.rules.wishes(S.cfg.things, kind.likes, kind.wishes, roll)
	local worth = 0
	for _, one in wants do
		worth += things[one.key].price * one.amount
	end
	local g: Guest = { id = made, shop = key, kind = kind, wants = wants, place = place, w = w, state = "comes", since = os.clock(), patience = kind.patience, prompt = nil, asked = 0, worth = worth }
	shop.seats[place] = g
	table.insert(shop.guests, g)
	S.walk:Go(w, shop.at[place].Position, 0.4, function()
		if g.state ~= "comes" then
			return
		end
		g.state, g.since = "waits", os.clock()
		S.walk:Face(w, w.at + shop.at[place].LookVector * 5)
		tell(g)
		g.prompt = S.zones:Prompt(w.core, S.cfg.serve, function(p: Player)
			S:Serve(p, g)
		end, 10, 0)
		S.Came:Fire(g)
	end)
	return g
end
function S:Guests(key: string): { Guest }
	return table.clone(shopOf(key).guests)
end
--- Who may serve there and hears when somebody was angry. nil for nobody.
function S:Owner(key: string, p: Player?)
	shopOf(key).owner = p
end
function S:Open(key: string, on: boolean)
	local shop = shopOf(key)
	shop.open = on
	if not on then
		for _, g in table.clone(shop.guests) do
			leave(g, "closed")
		end
	end
end
--- Stars from 0 to 5, since this server began.
function S:Rating(key: string): number
	return shopOf(key).rating
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/guests"]
	S.pick = ctx.shared["core/kit"].pick
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.rewards = ctx.systems["economy/rewards"]
	S.walk = ctx.systems["npc/walkers"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Came, S.Served, S.Left = signal.new(), signal.new(), signal.new()
	for _, one in cfg.things do
		things[one.key] = one
	end
	S.rewards:Track("Served")
	Players.PlayerRemoving:Connect(function(p)
		for _, shop in shops do
			if shop.owner == p then
				shop.owner = nil
			end
		end
	end)
	local workers = ctx.systems["npc/workers"]
	if workers then
		-- A helper of a player carries what lies ready in their bag to who waits longest.
		workers:Job("serve", function(p: Player): boolean
			local best: Guest? = nil
			local items = ((S.save:Get(p) or {}) :: any).items or {}
			for _, shop in shops do
				for _, g in shop.guests do
					local has = false
					for _, one in g.wants do
						has = has or (items[one.key] or 0) >= one.amount
					end
					if g.state == "waits" and has and (not shop.cfg.own or shop.owner == p) and (not best or g.since < best.since) then
						best = g
					end
				end
			end
			return best ~= nil and S:Serve(p, best)
		end)
	end
end
function S:Start()
	for _, one in S.cfg.shops do
		local shop: Shop = { cfg = one, open = one.open, owner = nil, door = S.kit:Spot(one.door), seats = {}, at = {}, next = os.clock() + 2, rating = 3, guests = {} }
		for name in string.gmatch(one.places, "%S+") do
			shop.at[name] = S.kit:Spot(name)
		end
		shops[one.key] = shop
	end
	S.kit:Every(0.5, function()
		local now = os.clock()
		for key, shop in shops do
			if shop.open and now >= shop.next and (not shop.cfg.own or shop.owner) then
				shop.next = now + S.rules.every(shop.cfg.every, shop.rating)
				if #shop.guests < shop.cfg.most then
					S:Come(key)
				end
			end
			for _, g in table.clone(shop.guests) do
				if g.state == "waits" then
					local share = math.clamp((now - g.since) / g.patience, 0, 1)
					g.w.model:SetAttribute("Share", math.round(share * 20) / 20)
					if share >= 1 then
						leave(g, "angry")
					end
				end
			end
		end
	end)
end
return S
