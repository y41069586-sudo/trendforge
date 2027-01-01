--!strict
-- Helpers walk their round and bring their owner something at its end.
local Players = game:GetService("Players")
local S = {} :: any
type Worker = { id: string, kind: any, level: number, w: any, step: number, state: string, till: number, load: Model?, owner: Player }
local kinds: { [string]: any } = {}
local bodies: { [Player]: { [string]: Worker } } = {}
local jobs: { [string]: (Player, any, any) -> boolean? } = {}
--- Where somebody's helper finds a place. May be replaced, so that everybody has an own workplace.
function S.Place(_p: Player, spot: string): CFrame
	return S.kit:Spot(spot)
end
--- What a step does with this name. fn(player, worker, step) returns true when there was something to do.
function S:Job(name: string, fn: (Player, any, any) -> boolean?)
	jobs[name] = fn
end
function S:List(p: Player): { [string]: any }
	local d = S.save:Get(p)
	return if d and d.workers then d.workers.list else {}
end
function S:Bodies(p: Player): { [string]: Worker }
	return bodies[p] or {}
end
local function count(list: { [string]: any }, key: string): number
	local n = 0
	for _, one in list do
		n += if one.kind == key then 1 else 0
	end
	return n
end
local function gives(kind: any, level: number, times: number): { any }
	local out = {}
	for _, prize in kind.gives do
		table.insert(out, { kind = prize.kind, key = prize.key, amount = math.max(1, math.floor(prize.amount * S.rules.more(S.cfg, level) * times + 0.5)) })
	end
	return out
end
local function show(p: Player)
	local list = S:List(p)
	local rows: { any } = {}
	for _, k in S.cfg.kinds do
		local have = count(list, k.key)
		table.insert(rows, { key = "+" .. k.key, title = k.name, about = `{k.about}{if k.about ~= "" then " " else ""}{S.cfg.here}: {have}/{k.most}`, icon = k.icon, color = k.color, acts = { { key = "hire", text = if have < k.most then `{S.cfg.hire} {S.short(S.rules.price(k.price, k.growth, have))}` else S.cfg.hire, off = have >= k.most } } })
	end
	local ids = {}
	for id, one in list do
		if kinds[one.kind] then
			table.insert(ids, id)
		end
	end
	table.sort(ids)
	for _, id in ids do
		local one = list[id]
		local k = kinds[one.kind]
		local top = one.level >= S.cfg.levels
		table.insert(rows, { key = id, title = k.name, about = `{S.cfg.level} {one.level}`, icon = k.icon, color = k.color, acts = {
			{ key = "train", text = if top then S.cfg.trainWord else `{S.cfg.trainWord} {S.short(S.rules.train(S.cfg, one.level))}`, off = top } :: any,
			{ key = "fire", text = S.cfg.fire, about = S.cfg.gone, icon = "door", main = false },
		} })
	end
	S.shelf:Fill(p, "Workers", rows)
end
local function unload(one: Worker)
	if one.load then
		one.load:Destroy()
		one.load = nil
	end
end
local function remove(p: Player, id: string)
	local one = bodies[p] and bodies[p][id]
	if one then
		unload(one)
		S.walk:Remove(one.w)
		bodies[p][id] = nil
	end
end
local function go(one: Worker)
	local step = one.kind.steps[one.step]
	one.state = "walks"
	S.walk:Go(one.w, S.Place(one.owner, step.spot).Position, 0.5, function()
		one.state, one.till = "works", os.clock() + step.seconds / S.rules.quick(S.cfg, one.level)
		S.walk:Act(one.w, "recover", math.min(step.seconds, 0.4))
	end)
end
-- Every helper that is saved stands in the world, no more and no fewer.
local function bring(p: Player)
	bodies[p] = bodies[p] or {}
	local list = S:List(p)
	for id in table.clone(bodies[p]) do
		if not list[id] then
			remove(p, id)
		end
	end
	for id, one in list do
		local k = kinds[one.kind]
		local there = bodies[p][id]
		if there then
			there.level = one.level
			there.w.speed = k.speed * S.rules.quick(S.cfg, one.level)
		elseif k and #k.steps > 0 then
			local w = S.walk:Add({ model = k.model, limbs = k.limbs, at = S.Place(p, k.steps[1].spot).Position, speed = k.speed * S.rules.quick(S.cfg, one.level), scale = k.scale, name = k.name })
			local new: Worker = { id = id, kind = k, level = one.level, w = w, step = 1, state = "works", till = os.clock() + 0.5, load = nil, owner = p }
			bodies[p][id] = new
		end
		if bodies[p][id] then
			S.labels:Set(bodies[p][id].w.core, { title = k.name, about = `{S.cfg.level} {one.level}`, tone = k.color })
		end
	end
	show(p)
end
local function add(d: any, key: string, free: boolean): string?
	d.workers = d.workers or { list = {}, made = 0, seen = os.time() }
	if not free and count(d.workers.list, key) >= kinds[key].most then
		return nil
	end
	d.workers.made += 1
	local id = "w" .. d.workers.made
	d.workers.list[id] = { kind = key, level = 1 }
	return id
end
--- Hires one for its price. Returns its id.
function S:Hire(p: Player, key: string): string?
	local k = kinds[key]
	if not k then
		return nil
	end
	local have, id = count(S:List(p), key), nil :: string?
	if have >= k.most then
		return nil
	end
	local price = S.rules.price(k.price, k.growth, have)
	local function put(d: any): boolean
		id = add(d, key, false)
		return id ~= nil
	end
	local ok = if price > 0 then S.money:Buy(p, "Coins", price, put) else S.save:Update(p, put)
	if not ok then
		return nil
	end
	bring(p)
	S.rewards:Count(p, "Workers", 1)
	S.Hired:Fire(p, key, id)
	return id
end
--- One level more for coins: more prizes, quicker legs.
function S:Train(p: Player, id: string): boolean
	local one = S:List(p)[id]
	if not one or one.level >= S.cfg.levels then
		return false
	end
	local ok = S.money:Buy(p, "Coins", math.max(1, S.rules.train(S.cfg, one.level)), function(d: any): boolean
		local now = d.workers and d.workers.list[id]
		if not now or now.level ~= one.level then
			return false
		end
		now.level += 1
		return true
	end)
	if ok then
		bring(p)
	end
	return ok
end
function S:Fire(p: Player, id: string): boolean
	local ok = S.save:Update(p, function(d: any): boolean
		if not d.workers or not d.workers.list[id] then
			return false
		end
		d.workers.list[id] = nil
		return true
	end)
	if ok then
		bring(p)
	end
	return ok
end
-- What they earned while nobody was there. Only coins, and only for places without a job.
local function welcome(p: Player)
	local d = S.save:Get(p)
	if not d or not d.workers or S.cfg.away <= 0 then
		return
	end
	local gone, coins = os.time() - (d.workers.seen or os.time()), 0
	for _, one in d.workers.list do
		local k = kinds[one.kind]
		if not k or #k.steps == 0 then
			continue
		end
		local points, seconds = {}, {}
		for i, step in k.steps do
			points[i], seconds[i] = S.Place(p, step.spot).Position, step.seconds / S.rules.quick(S.cfg, one.level)
		end
		local rounds = S.rules.away(S.cfg, gone, S.rules.round(points, seconds, k.speed * S.rules.quick(S.cfg, one.level)))
		for _, prize in if rounds > 0 then gives(k, one.level, rounds) else {} do
			coins += if prize.kind == "coins" and prize.key == "" then prize.amount else 0
		end
	end
	S.save:Update(p, function(draft: any): boolean
		draft.workers.seen = os.time()
		return true
	end)
	if coins > 0 then
		S.money:Earn(p, "Coins", coins)
		S.card:Show(p, "away", { place = "middle", title = S.cfg.label, about = (S.cfg.back:gsub("{coins}", S.short(coins))), seconds = 6, close = true })
		S.Away:Fire(p, coins, gone)
	end
end
local function work(p: Player, one: Worker)
	local step = one.kind.steps[one.step]
	local did: boolean? = true
	if step.job ~= "" then
		local job = jobs[step.job]
		if not job then
			warn(`[npc/workers] There is no job {step.job}`)
		end
		did = if job then job(p, one, step) else false
	end
	if not did then
		-- Nothing to do there yet, it looks again in a moment.
		one.till = os.clock() + 1
		return
	end
	unload(one)
	if step.carries ~= "" then
		local load = S.kit:Make(step.carries, one.w.core.CFrame * CFrame.new(0, one.w.tall * 0.55, -1.2), 1, false, one.w.model)
		for _, part in load:GetDescendants() do
			if part:IsA("BasePart") then
				part.Anchored = false
				part.Massless = true
			end
		end
		local weld = Instance.new("WeldConstraint")
		weld.Part0, weld.Part1 = one.w.core, load.PrimaryPart
		weld.Parent = load
		for _, part in load:GetDescendants() do
			if part:IsA("BasePart") and part ~= load.PrimaryPart then
				local hold = Instance.new("WeldConstraint")
				hold.Part0, hold.Part1 = load.PrimaryPart, part
				hold.Parent = part
			end
		end
		load.Name = "Load"
		one.load = load
	end
	if one.step == #one.kind.steps then
		S.prizes:Give(p, gives(one.kind, one.level, 1), false)
		S.Round:Fire(p, one.kind.key, one.id)
	end
	one.step = one.step % #one.kind.steps + 1
	go(one)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["npc/workers"]
	S.short = ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.walk = ctx.systems["npc/walkers"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.shelf = ctx.systems["ui/shelf"]
	local signal = ctx.shared["core/signal"]
	S.Hired, S.Round, S.Away = signal.new(), signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	S.rewards:Track("Workers")
	S.prizes:Kind("worker", function(p: Player, key: string): boolean
		local ok = kinds[key] ~= nil and S.save:Update(p, function(d: any): boolean
			return add(d, key, true) ~= nil
		end)
		if ok then
			bring(p)
		end
		return ok
	end)
	S.shelf:Window("Workers", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): any
		if act == "hire" then
			return S:Hire(p, string.sub(row, 2)) ~= nil
		elseif act == "train" then
			return S:Train(p, row)
		end
		return S:Fire(p, row)
	end)
	Players.PlayerRemoving:Connect(function(p)
		for id in table.clone(bodies[p] or {}) do
			remove(p, id)
		end
		bodies[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		while p.Parent and not S.save:Get(p) do
			task.wait(0.2)
		end
		if p.Parent then
			welcome(p)
			bring(p)
		end
	end)
	S.kit:Every(0.2, function()
		for p, list in bodies do
			for _, one in list do
				if one.state == "works" and os.clock() >= one.till then
					work(p, one)
				end
			end
		end
	end)
	-- The time somebody was seen last, for what goes on while they are away.
	S.kit:Every(30, function()
		for p in bodies do
			S.save:Update(p, function(d: any): boolean
				if not d.workers then
					return false
				end
				d.workers.seen = os.time()
				return true
			end)
		end
	end)
end
return S
