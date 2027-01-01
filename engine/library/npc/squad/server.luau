--!strict
-- Units that belong to a player: they keep their place, see enemies and fight.
local Players = game:GetService("Players")
local S = {} :: any
type Unit = { kind: any, key: string, w: any, ready: number, foe: any, owner: Player, looked: number }
type Army = { units: { Unit }, order: string, at: Vector3, look: Vector3, back: { { key: string, at: number } } }
local kinds: { [string]: any } = {}
local armies: { [Player]: Army } = {}
local ownerOf: { [any]: Player } = {}
local strong: { [Player]: { [string]: number } } = {}
local function size(key: string): number
	return if kinds[key] then kinds[key].room else 0
end
local function saved(p: Player): { [string]: number }
	local d = S.save:Get(p)
	return if d and d.squad then d.squad else {}
end
function S:Units(p: Player): { Unit }
	return if armies[p] then table.clone(armies[p].units) else {}
end
local function show(p: Player)
	local have = saved(p)
	local used = S.rules.room(have, size)
	local rows = {}
	for _, k in S.cfg.kinds do
		local n = have[k.key] or 0
		local acts = { { key = "buy", text = `{S.cfg.buy} {S.short(k.price)}`, off = used + k.room > S.cfg.room } } :: { any }
		if n > 0 then
			table.insert(acts, { key = "home", text = S.cfg.home, title = S.cfg.home, icon = "door", main = false })
		end
		table.insert(rows, { key = k.key, title = k.name, about = `{k.about}{if k.about ~= "" then " " else ""}{S.cfg.here}: {n}`, icon = k.icon, color = k.color, acts = acts })
	end
	S.shelf:Fill(p, "Squad", rows)
	p:SetAttribute("SquadSize", used)
end
local function power(p: Player): number
	local all = 1
	for _, factor in strong[p] or {} do
		all *= factor
	end
	return all
end
local function stand(p: Player, key: string, at: Vector3)
	local army, k = armies[p], kinds[key]
	local w = S.walk:Add({ model = k.model, limbs = k.limbs, at = at, speed = k.speed, scale = k.scale, name = k.name, health = k.health * power(p), team = "squad" .. p.UserId })
	ownerOf[w.model] = p
	w.model.Destroying:Once(function()
		ownerOf[w.model] = nil
	end)
	table.insert(army.units, { kind = k, key = key, w = w, ready = 0, foe = nil, owner = p, looked = 0 })
end
local function drop(p: Player, unit: Unit, fell: boolean)
	local army = armies[p]
	local i = if army then table.find(army.units, unit) else nil
	if i then
		table.remove(army.units, i)
	end
	S.targets:Remove(unit.w.model)
	S.walk:Remove(unit.w, fell)
end
--- All units that are saved and not on their way back stand around their leader.
function S:Bring(p: Player)
	local army, root = armies[p], S.kit:Body(p)
	if not army or not root then
		return
	end
	local have: { [string]: number } = {}
	for _, unit in army.units do
		have[unit.key] = (have[unit.key] or 0) + 1
	end
	for _, one in army.back do
		have[one.key] = (have[one.key] or 0) + 1
	end
	for key, n in saved(p) do
		for _ = (have[key] or 0) + 1, if kinds[key] then n else 0 do
			stand(p, key, root.Position + root.CFrame.Rotation * S.rules.place(#army.units + 1, #army.units + 1, S.cfg.gap))
		end
	end
end
local function join(d: any, key: string): boolean
	d.squad = d.squad or {}
	if S.rules.room(d.squad, size) + kinds[key].room > S.cfg.room then
		return false
	end
	d.squad[key] = (d.squad[key] or 0) + 1
	return true
end
local function joined(p: Player, key: string)
	S:Bring(p)
	show(p)
	S.Joined:Fire(p, key)
end
--- One more unit for nothing. Returns false when there is no room.
function S:Give(p: Player, key: string): boolean
	local ok = kinds[key] ~= nil and S.save:Update(p, function(d: any): boolean
		return join(d, key)
	end)
	if ok then
		joined(p, key)
	end
	return ok
end
--- Recruits one for its price.
function S:Buy(p: Player, key: string): boolean
	local k = kinds[key]
	if not k then
		return false
	end
	if S.rules.room(saved(p), size) + k.room > S.cfg.room then
		S.kit:Say(p, S.cfg.full)
		return false
	end
	if k.price == 0 then
		return S:Give(p, key)
	end
	local ok = S.money:Buy(p, "Coins", k.price, function(d: any): boolean
		return join(d, key)
	end)
	if ok then
		joined(p, key)
	end
	return ok
end
--- Sends one home for good, that makes room.
function S:Home(p: Player, key: string): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		if not d.squad or (d.squad[key] or 0) < 1 then
			return false
		end
		d.squad[key] = if d.squad[key] > 1 then d.squad[key] - 1 else nil
		return true
	end)
	if ok then
		local army = armies[p]
		for i, one in army.back do
			if one.key == key then
				table.remove(army.back, i)
				show(p)
				return true
			end
		end
		for _, unit in table.clone(army.units) do
			if unit.key == key then
				drop(p, unit, false)
				break
			end
		end
		show(p)
	end
	return ok
end
--- follow, hold where they are, attack whoever they see, or go to a place and hold it.
function S:Order(p: Player, order: string, at: Vector3?): boolean
	local army, root = armies[p], S.kit:Body(p)
	if not army or not root or not table.find(S.rules.orders, order) then
		return false
	end
	if order == "go" and not at then
		return false
	end
	army.order = order
	army.at = at or root.Position
	local way = (army.at - root.Position) * Vector3.new(1, 0, 1)
	army.look = if order == "go" and way.Magnitude > 1 then way.Unit else root.CFrame.LookVector
	for _, unit in army.units do
		unit.foe = nil
	end
	p:SetAttribute("SquadOrder", order)
	S.Ordered:Fire(p, order)
	return true
end
--- Upgrades: factor on health and damage of the units somebody has, nil ends it.
function S:Strong(p: Player, source: string, factor: number?)
	local before = power(p)
	strong[p] = strong[p] or {}
	strong[p][source] = factor :: any
	local change = power(p) / before
	for _, unit in S:Units(p) do
		for _, name in { "MaxHealth", "Health" } do
			unit.w.model:SetAttribute(name, ((unit.w.model:GetAttribute(name) or 0) :: number) * change)
		end
	end
end
local function belongs(p: Player, army: Army, i: number): Vector3?
	local off = S.rules.place(i, #army.units, S.cfg.gap)
	if army.order == "follow" or army.order == "attack" then
		local root = S.kit:Body(p)
		return if root then root.Position + root.CFrame.Rotation * off else nil
	end
	return army.at + CFrame.lookAt(Vector3.zero, army.look).Rotation * (off - Vector3.new(0, 0, S.cfg.gap))
end
local function think(p: Player, army: Army, unit: Unit, i: number)
	local w, k, now = unit.w, unit.kind, os.clock()
	local home = belongs(p, army, i)
	if not home then
		return
	end
	local leash = S.rules.leash(army.order, S.cfg.leash, S.cfg.sight)
	local foe = unit.foe
	if foe and (not S.targets:Alive(foe) or not S.targets:Hostile(w.model, foe)) then
		foe = nil
	end
	local at = if foe then S.targets:At(foe) else nil
	if at and ((at - home) * Vector3.new(1, 0, 1)).Magnitude > leash + k.reach then
		foe, at = nil, nil
	end
	-- Looking around costs something, so each does it twice a second.
	if not foe and now - unit.looked > 0.5 then
		unit.looked = now
		for _, one in S.targets:Near(w.at, S.cfg.sight, w.model) do
			if ((one.at - home) * Vector3.new(1, 0, 1)).Magnitude <= leash + k.reach then
				foe, at = one.who, one.at
				break
			end
		end
	end
	unit.foe = foe
	if foe and at then
		local far = ((at - w.at) * Vector3.new(1, 0, 1)).Magnitude
		if far <= k.reach + 1.5 and (k.reach <= 10 or S.targets:Clear(w.at + Vector3.new(0, 2, 0), at, { foe, w.model })) then
			S.walk:Go(w, nil)
			S.walk:Face(w, at)
			if now >= unit.ready then
				unit.ready = now + k.rate
				S.walk:Act(w, "recover", 0.25)
				if k.reach > 10 then
					S.net:Send("all", "squadshot", { from = w.at + Vector3.new(0, 2, 0), to = at, color = k.color })
				end
				S.targets:Hurt(foe, k.damage * power(p), { by = w.model, credit = p, kind = "squad" })
			end
		else
			w.speed = k.speed
			S.walk:Go(w, at, math.max(0.5, k.reach * 0.8))
		end
		return
	end
	local way = ((home - w.at) * Vector3.new(1, 0, 1)).Magnitude
	if way > 90 then
		S.walk:Put(w, home)
	elseif way > 1.5 then
		w.speed = math.max(k.speed, if army.order == "hold" or army.order == "go" then 0 else way * 1.6)
		S.walk:Go(w, home, 0.5)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/squad"]
	S.short = ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.targets = ctx.systems["core/targets"]
	S.money = ctx.systems["economy/currency"]
	S.walk = ctx.systems["npc/walkers"]
	S.shelf = ctx.systems["ui/shelf"]
	local signal = ctx.shared["core/signal"]
	S.Joined, S.Lost, S.Ordered = signal.new(), signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	ctx.systems["economy/prizes"]:Kind("unit", function(p: Player, key: string): boolean
		return S:Give(p, key)
	end)
	-- A unit may hurt whom its leader may hurt, and the other way round.
	table.insert(S.targets.Rules, 1, function(by: any, who: any): boolean?
		local a, b = ownerOf[by] or by, ownerOf[who] or who
		if a == by and b == who then
			return nil
		end
		if a == b then
			return false
		end
		return if a == nil then true else S.targets:Hostile(a, b)
	end)
	S.targets.Fell:Connect(function(who: any, by: any)
		local p = ownerOf[who]
		local army = if p then armies[p] else nil
		for _, unit in if army then table.clone(army.units) else {} do
			if unit.w.model == who then
				drop(p, unit, true)
				if cfg.back > 0 then
					table.insert((army :: Army).back, { key = unit.key, at = os.clock() + cfg.back })
				end
				S.Lost:Fire(p, unit.key, by)
			end
		end
	end)
	local far = { kind = "number", min = -100000, max = 100000 }
	S.net:Bind("squad", { order = { kind = "string", max = 10 }, x = far, y = far, z = far }, function(p: Player, d: any): boolean
		local root, at = S.kit:Body(p), Vector3.new(d.x, d.y, d.z)
		if not root or #S:Units(p) == 0 or (d.order == "go" and (at - root.Position).Magnitude > 400) then
			return false
		end
		return S:Order(p, d.order, if d.order == "go" then S.kit:Ground(at) else nil)
	end)
	S.shelf:Window("Squad", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): any
		return if act == "buy" then S:Buy(p, row) else S:Home(p, row)
	end)
	Players.PlayerRemoving:Connect(function(p)
		for _, unit in S:Units(p) do
			drop(p, unit, false)
		end
		armies[p], strong[p] = nil, nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		while p.Parent and not S.save:Get(p) do
			task.wait(0.2)
		end
		if not p.Parent then
			return
		end
		armies[p] = { units = {}, order = "follow", at = Vector3.zero, look = Vector3.new(0, 0, -1), back = {} }
		p:SetAttribute("SquadOrder", "follow")
		S.save:Update(p, function(d: any): boolean
			if d.squad then
				return false
			end
			d.squad = {}
			for _, key in S.cfg.start do
				join(d, key)
			end
			return true
		end)
		S:Bring(p)
		show(p)
	end)
	S.kit:Every(0.2, function()
		for p, army in armies do
			for i = #army.back, 1, -1 do
				if os.clock() >= army.back[i].at then
					table.remove(army.back, i)
				end
			end
			S:Bring(p)
			for i, unit in table.clone(army.units) do
				think(p, army, unit, i)
			end
		end
	end)
end
return S
