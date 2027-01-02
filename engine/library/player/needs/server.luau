--!strict
-- Hunger, thirst, warmth, sleep, air: what runs down and what fills it.
local Players = game:GetService("Players")
local S = {} :: any
local have: { [Player]: { [string]: number } } = {}
local before: { [Player]: { [string]: number } } = {}
local places: { { need: string, at: Vector3, radius: number, rate: number } } = {}
local function start(p: Player)
	local all = {}
	for _, n in S.cfg.needs do
		all[n.key] = n.start
	end
	have[p], before[p] = all, {}
end
function S:Get(p: Player, need: string): number
	return if have[p] then have[p][need] or 0 else 0
end
--- Fills or takes: :Add(p, "hunger", 30)
function S:Add(p: Player, need: string, n: number)
	if have[p] and have[p][need] then
		have[p][need] = math.clamp(have[p][need] + n, 0, 100)
		p:SetAttribute("Need_" .. need, math.floor(have[p][need]))
	end
end
--- A place that fills a need, like a fire or a bed. Returns a function that ends it.
function S:Place(need: string, at: Vector3, radius: number, rate: number): () -> ()
	local place = { need = need, at = at, radius = radius, rate = rate }
	table.insert(places, place)
	return function()
		local i = table.find(places, place)
		if i then
			table.remove(places, i)
		end
	end
end
--- Eats, drinks or uses an item of the bag.
function S:Eat(p: Player, item: string): boolean
	for _, food in S.cfg.foods do
		if food.item == item and S.kit:Body(p) then
			if S:Get(p, food.need) >= 99 and food.amount > 0 then
				return false
			end
			local ok = S.save:Update(p, function(d: any): boolean
				if (d.items and d.items[item] or 0) < 1 then
					return false
				end
				d.items[item] = if d.items[item] > 1 then d.items[item] - 1 else nil
				return true
			end)
			if ok then
				S:Add(p, food.need, food.amount)
				if food.effect ~= "" then
					S.effects:Give(p, food.effect, food.seconds)
				end
				S.motion:Play(p, "reach")
				S.net:Send(p, "ate", { item = item })
				S.Ate:Fire(p, item)
			end
			return ok
		end
	end
	return false
end
-- What there is to eat changes in many places, so it is looked at once a second.
local shown: { [Player]: string } = {}
local function bag(p: Player)
	local d = S.save:Get(p)
	local out, words = {}, ""
	for _, food in S.cfg.foods do
		out[food.item] = d and d.items and d.items[food.item] or 0
		words ..= out[food.item] .. ","
	end
	if words ~= shown[p] then
		shown[p] = words
		S.net:Send(p, "foods", out)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/needs"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.effects = ctx.systems["core/effects"]
	S.motion = ctx.systems["player/motion"]
	S.Ate, S.Low, S.Empty = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	S.net:Bind("eat", { item = { kind = "string", max = 40 } }, function(p: Player, d: any)
		return S:Eat(p, d.item)
	end)
	Players.PlayerRemoving:Connect(function(p)
		have[p], before[p], shown[p] = nil, nil, nil
	end)
end
function S:Start()
	for _, place in S.cfg.places do
		S:Place(place.need, S.kit:Spot(place.spot).Position, place.radius, place.rate)
	end
	S.kit:Each(function(p: Player)
		start(p)
		p.CharacterAdded:Connect(function()
			start(p)
		end)
	end)
	S.kit:Every(1, function(dt: number)
		for p, all in have do
			bag(p)
			local root, human = S.kit:Body(p)
			if not root or not human or not S.Running(p) then
				continue
			end
			local slow = 1
			for _, n in S.cfg.needs do
				local fill = 0
				for _, place in places do
					if place.need == n.key and (place.at - root.Position).Magnitude <= place.radius then
						fill = math.max(fill, place.rate)
					end
				end
				all[n.key] = S.rules.drain(all[n.key], dt, n.drain, if human.MoveDirection.Magnitude > 0.1 then n.moving else 1, fill)
				p:SetAttribute("Need_" .. n.key, math.floor(all[n.key]))
				local state = S.rules.state(all[n.key], S.cfg.low)
				if state > (before[p][n.key] or 0) then
					if state == 2 then
						S.Empty:Fire(p, n.key)
						S.kit:Say(p, n.empty)
					else
						S.Low:Fire(p, n.key)
						S.kit:Say(p, n.warn)
					end
				end
				before[p][n.key] = state
				if state == 2 then
					slow = math.min(slow, n.slow)
					if n.hurt > 0 then
						human:TakeDamage(n.hurt * dt)
					end
				end
			end
			S.effects:Bonus(p, "needs", if slow < 1 then { speed = slow } else nil)
		end
	end)
end
--- Replace it to stop the needs in a lobby, a shop or at night only.
function S.Running(_p: Player): boolean
	return true
end
return S
