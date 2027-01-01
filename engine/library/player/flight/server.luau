--!strict
local Players = game:GetService("Players")
local S = {} :: any
local kinds: { [string]: any } = {}
type Flight = { key: string?, on: boolean, fuel: number, at: number }
local flights: { [Player]: Flight } = {}
local function of(p: Player): Flight
	local f: Flight = flights[p] or { key = nil, on = false, fuel = 1e9, at = os.clock() }
	flights[p] = f
	return f
end
local function tell(p: Player)
	local f = of(p)
	local d = S.save:Get(p)
	p:SetAttribute("Flying", if f.on then f.key else nil)
	S.net:Send(p, "flight", { key = f.key or "", on = f.on, fuel = f.fuel, own = d and d.flight and d.flight.own or {} })
end
local function wear(p: Player)
	local k = kinds[of(p).key or ""]
	S.kit:Wear(p, "Flight", if k then k.model else nil, if k and k.on == "feet" then "body" else "back", if k and k.on == "feet" then CFrame.new(0, -3.4, 0) else nil)
end
--- What somebody flies with, nil takes it off.
function S:Use(p: Player, key: string?)
	assert(key == nil or kinds[key], `Nobody can fly with {key}`)
	local f = of(p)
	f.key, f.on = key, false
	-- Endless wings have no tank: their 0 must not empty the next one.
	f.fuel = if key and kinds[key].fuel > 0 then math.min(f.fuel, kinds[key].fuel) else f.fuel
	wear(p)
	tell(p)
end
function S:Start_(p: Player): boolean
	local f = of(p)
	local k = kinds[f.key or ""]
	local root, human = S.kit:Body(p)
	if not k or f.on or not root or not human or human.Sit or (k.fuel > 0 and f.fuel < math.min(1, k.fuel * 0.1)) or not S.Allowed(p) then
		return false
	end
	f.on, f.at = true, os.clock()
	tell(p)
	S.Began:Fire(p, f.key)
	return true
end
function S:Stop(p: Player)
	local f = of(p)
	if f.on then
		f.on = false
		tell(p)
		S.Ended:Fire(p, f.key)
	end
end
function S:Flying(p: Player): boolean
	return flights[p] ~= nil and flights[p].on
end
--- Replace it to forbid flying in rounds, rooms or fights.
function S.Allowed(_p: Player): boolean
	return true
end
--- Gives something to fly with for good.
function S:Give(p: Player, key: string): boolean
	assert(kinds[key], "There is no " .. key)
	local ok = S.save:Update(p, function(d: any): boolean
		d.flight = d.flight or { own = {} }
		if d.flight.own[key] then
			return false
		end
		d.flight.own[key], d.flight.on = true, key
		return true
	end)
	if ok then
		S:Use(p, key)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/flight"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.Began, S.Ended = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	ctx.systems["economy/prizes"]:Kind("flight", function(p: Player, key: string, _n: number): boolean
		return S:Give(p, key)
	end)
	S.net:Bind("fly", { on = { kind = "boolean" } }, function(p: Player, d: any)
		if d.on then
			return S:Start_(p)
		end
		S:Stop(p)
		return true
	end)
	S.net:Bind("flybuy", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local k, have = kinds[d.key], S.save:Get(p)
		if not k or not have then
			return false
		end
		if k.price <= 0 or (have.flight and have.flight.own[d.key]) then
			if ((p:GetAttribute("Level") :: number?) or 1) < k.level then
				return false
			end
			S:Use(p, d.key)
			return S.save:Update(p, function(draft: any): boolean
				draft.flight = draft.flight or { own = {} }
				draft.flight.on = d.key
				return true
			end)
		end
		if ((p:GetAttribute("Level") :: number?) or 1) < k.level then
			return false
		end
		local ok = S.money:Buy(p, "Coins", k.price, function(draft: any): boolean
			draft.flight = draft.flight or { own = {} }
			draft.flight.own[d.key], draft.flight.on = true, d.key
			return true
		end)
		if ok then
			S:Use(p, d.key)
		end
		return ok
	end, true)
	S.net:Bind("flylook", {}, function(p: Player)
		tell(p)
		return true
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		local last = d.flight and d.flight.on
		for _, k in cfg.kinds do
			last = last or if k.price <= 0 and k.level <= 1 then k.key else nil
		end
		if last and kinds[last] then
			S:Use(p, last)
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		flights[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			S:Stop(p)
			task.wait(0.3)
			wear(p)
		end)
	end)
	S.kit:Every(0.25, function(dt: number)
		for p, f in flights do
			local k = kinds[f.key or ""]
			if k and k.fuel > 0 then
				f.fuel = S.rules.fuel(f.fuel, dt, f.on, k.fuel, k.refill)
				p:SetAttribute("FlightFuel", math.floor(f.fuel / k.fuel * 100) / 100)
			end
			local root = S.kit:Body(p)
			if f.on and (not root or (k and k.fuel > 0 and f.fuel <= 0) or not S.Allowed(p)) then
				S:Stop(p)
			end
		end
	end)
end
return S
