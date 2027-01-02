--!strict
-- Who rides what. The body moves on the own device, here stands who may.
local Players = game:GetService("Players")
local S = {} :: any
type Stand = { cfg: any, at: CFrame, model: Model?, back: number?, by: Player? }
local kinds: { [string]: any } = {}
local riding: { [Player]: { key: string, stand: Stand?, guests: { Player }, prompt: any } } = {}
local behind: { [Player]: { with: Player, weld: Instance } } = {}
local sources: { [Player]: { [string]: any } } = {}
local stands: { Stand } = {}
--- May be replaced: whether somebody may ride now, like not in a round or a room.
function S.Allowed(_p: Player): boolean
	return true
end
--- The key of what somebody rides, nil when they walk.
function S:Riding(p: Player): string?
	return if riding[p] then riding[p].key else nil
end
local function owned(p: Player): { [string]: boolean }
	local d = S.save:Get(p)
	return if d and d.rides then d.rides.own else {}
end
local function has(p: Player, key: string): boolean
	local k = kinds[key]
	return k ~= nil and ((k.price == 0 and not k.locked) or owned(p)[key] == true)
end
--- What the call button brings.
function S:Mine(p: Player): string?
	local d = S.save:Get(p)
	local last = if d and d.rides then d.rides.last else nil
	if last and has(p, last) then
		return last
	end
	for _, k in S.cfg.kinds do
		if has(p, k.key) then
			return k.key
		end
	end
	return nil
end
local function show(p: Player)
	local rows = {}
	local now = S:Mine(p)
	for _, k in S.cfg.kinds do
		local own = has(p, k.key)
		if not k.locked or own then
			table.insert(rows, { key = k.key, title = k.name, about = k.about, icon = k.icon, color = k.color, acts = { { key = "take", text = if k.key == now then S.cfg.inUse elseif own then S.cfg.use else `{S.cfg.buy} {S.short(k.price)}`, off = k.key == now } } })
		end
	end
	S.shelf:Fill(p, "Rides", rows)
	p:SetAttribute("HasRide", now ~= nil)
end
local function leave(guest: Player)
	local one = behind[guest]
	if not one then
		return
	end
	behind[guest] = nil
	one.weld:Destroy()
	guest:SetAttribute("RideWith", nil)
	local ride = riding[one.with]
	local i = if ride then table.find(ride.guests, guest) else nil
	if ride and i then
		table.remove(ride.guests, i)
	end
end
--- Gets somebody off, also one who sits behind.
function S:Off(p: Player)
	leave(p)
	local ride = riding[p]
	if not ride then
		return
	end
	riding[p] = nil
	for _, guest in table.clone(ride.guests) do
		leave(guest)
	end
	if ride.prompt then
		ride.prompt:Destroy()
	end
	if ride.stand then
		ride.stand.back, ride.stand.by = os.clock() + S.cfg.back, nil
	end
	p:SetAttribute("Riding", nil)
	S.Gone:Fire(p, ride.key)
end
local function sit(guest: Player, p: Player)
	local ride = riding[p]
	local root, mine = S.kit:Body(p), S.kit:Body(guest)
	if not ride or not root or not mine or guest == p or riding[guest] or behind[guest] or #ride.guests >= kinds[ride.key].seats - 1 then
		return
	end
	table.insert(ride.guests, guest)
	local i = #ride.guests
	S.kit:Put(guest, root.CFrame * CFrame.new(0, 0, 1.9 * i))
	local weld = Instance.new("WeldConstraint")
	weld.Name = "RideWeld"
	weld.Part0, weld.Part1 = root, mine
	weld.Parent = mine
	behind[guest] = { with = p, weld = weld }
	guest:SetAttribute("RideWith", p.UserId)
end
local function water(at: Vector3): boolean
	for _, one in S.cfg.waters do
		local spot = S.kit:Spot(one.spot).Position
		if ((at - spot) * Vector3.new(1, 0, 1)).Magnitude < one.radius then
			return true
		end
	end
	local hit = workspace:Raycast(at + Vector3.new(0, 4, 0), Vector3.new(0, -40, 0))
	return hit ~= nil and hit.Material == Enum.Material.Water
end
--- Puts somebody on a ride, owned or not.
function S:Use(p: Player, key: string, stand: any?): boolean
	local k = assert(kinds[key], "There is no ride " .. key)
	local root, human = S.kit:Body(p)
	if not root or not human or human.SeatPart or not S.Allowed(p) then
		return false
	end
	if k.on == "water" and not water(root.Position) and not stand then
		S.kit:Say(p, S.cfg.dry)
		return false
	end
	S:Off(p)
	local ride = { key = key, stand = stand, guests = {} :: { Player }, prompt = nil :: any }
	riding[p] = ride
	if k.seats > 1 then
		ride.prompt = S.zones:Prompt(root, S.cfg.join, function(guest: Player)
			sit(guest, p)
		end, 9, 0)
	end
	p:SetAttribute("Riding", key)
	S.On:Fire(p, key)
	return true
end
--- A ride for good.
function S:Give(p: Player, key: string): boolean
	assert(kinds[key], "There is no ride " .. key)
	local ok = S.save:Update(p, function(d: any): boolean
		d.rides = d.rides or { own = {} }
		d.rides.own[key], d.rides.last = true, key
		return true
	end)
	show(p)
	return ok
end
--- Upgrades under the name of their source: {speed, pull, turn, boost} as factors, nil ends them.
function S:Faster(p: Player, source: string, factors: any?)
	sources[p] = sources[p] or {}
	sources[p][source] = factors
	local sum: { [string]: number } = S.rules.sum(sources[p])
	local names: { [string]: string } = { speed = "RideSpeed", pull = "RidePull", turn = "RideTurn", boost = "RideBoost" }
	for name, attribute in names do
		p:SetAttribute(attribute, if sum[name] == 1 then nil else sum[name])
	end
end
local function take(p: Player, key: string): boolean
	local k = kinds[key]
	if not k or (k.locked and not owned(p)[key]) then
		return false
	end
	local function mine(d: any): boolean
		d.rides = d.rides or { own = {} }
		d.rides.last = key
		if k.price > 0 then
			d.rides.own[key] = true
		end
		return true
	end
	local ok = if has(p, key) then S.save:Update(p, mine) else S.money:Buy(p, "Coins", k.price, mine)
	if ok then
		show(p)
		if riding[p] then
			S:Use(p, key)
		end
	end
	return ok
end
local function put(one: Stand)
	local k = kinds[one.cfg.kind]
	local model = S.kit:Make(k.model, one.at, k.scale, false)
	model.Name = "Ride_" .. k.key
	one.model = model
	S.zones:Prompt(model.PrimaryPart, S.cfg.get, function(p: Player)
		if one.model and not one.by and S:Use(p, k.key, one) then
			one.by = p
			one.model:Destroy()
			one.model = nil
			S.kit:Put(p, one.at * CFrame.new(0, k.seat, 0))
		end
	end, 11, 0)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/ride"]
	S.short = ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.shelf = ctx.systems["ui/shelf"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.On, S.Gone, S.Jumped = signal.new(), signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	ctx.systems["economy/prizes"]:Kind("ride", function(p: Player, key: string): boolean
		return kinds[key] ~= nil and S:Give(p, key)
	end)
	S.net:Bind("ride", { act = { kind = "string", max = 8 } }, function(p: Player, d: any): boolean
		if d.act == "jump" then
			if riding[p] then
				S.Jumped:Fire(p)
			end
			return riding[p] ~= nil
		elseif d.act ~= "call" then
			return false
		elseif riding[p] or behind[p] then
			S:Off(p)
			return true
		end
		local key = S:Mine(p)
		return key ~= nil and S:Use(p, key)
	end)
	S.shelf:Window("Rides", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): any
		return act == "take" and take(p, row)
	end)
	S.save.Ready:Connect(show)
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			S:Off(p)
		end)
	end)
	Players.PlayerRemoving:Connect(function(p)
		S:Off(p)
		sources[p] = nil
	end)
end
function S:Start()
	for _, one in S.cfg.stands do
		assert(kinds[one.kind], "There is no ride " .. one.kind)
		local stand: Stand = { cfg = one, at = S.kit:Spot(one.spot) * CFrame.Angles(0, -math.rad(one.turn), 0), model = nil, back = nil, by = nil }
		table.insert(stands, stand)
		put(stand)
	end
	S.kit:Every(0.25, function()
		for _, one in stands do
			if one.back and os.clock() >= one.back then
				one.back = nil
				put(one)
			end
		end
		for p in table.clone(riding) do
			if not S.kit:Body(p) then
				S:Off(p)
			end
		end
		for guest in table.clone(behind) do
			if not S.kit:Body(guest) then
				leave(guest)
			end
		end
	end)
end
return S
