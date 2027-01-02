--!strict
-- Plots of places where things grow by the clock of the world, so also while nobody is there.
local Players = game:GetService("Players")
local S = {} :: any
type Place = { at: CFrame, pad: BasePart, prompt: any, model: Model?, seen: string }
type Plot = { spot: CFrame, cfg: any, places: { Place }, sign: BasePart, owner: Player? }
local plots: { Plot } = {}
local of: { [Player]: Plot } = {}
local kinds: { [string]: any } = {}
local faster: { [Player]: { [string]: number } } = {}
local ripe: { [Player]: { [string]: boolean } } = {}
local told: { [Player]: boolean } = {}
local dice = Random.new()
local function cells(p: Player): { [string]: any }
	local d = S.save:Get(p)
	return if d and d.grow then d.grow.cells else {}
end
local function speed(p: Player): number
	local all = 1
	for _, factor in faster[p] or {} do
		all *= factor
	end
	return all
end
local function whole(p: Player, cell: any): number
	return kinds[cell.kind].seconds / speed(p)
end
local function variant(key: string?): any
	for _, one in S.cfg.variants do
		if one.key == key then
			return one
		end
	end
	return nil
end
local function clear(place: Place)
	if place.model then
		place.model:Destroy()
		place.model = nil
	end
	place.seen = ""
end
-- What stands on a place and what its button says.
local function draw(p: Player?, plot: Plot, i: number, cell: any)
	local place = plot.places[i]
	if not p or not cell or not kinds[cell.kind] then
		clear(place)
		place.prompt.ActionText = S.cfg.plant
		return
	end
	local kind, now = kinds[cell.kind], os.time()
	local all = whole(p, cell)
	local grown = S.rules.grown(cell, now, S.cfg.dry)
	local stage = S.rules.stage(grown, all, #kind.looks)
	local done = grown >= all
	local rare = if done then variant(cell.rare) else nil
	local seen = `{cell.kind} {stage} {if rare then rare.key else ""}`
	if seen ~= place.seen then
		clear(place)
		place.seen = seen
		local look = kind.looks[stage]
		local model = S.models:Make(look.model, { scale = look.scale * (if rare then rare.scale else 1), coat = if rare and rare.coat ~= "none" then rare.coat else nil })
		model:PivotTo(place.at)
		model.Name = "Grow"
		model.Parent = S.kit.folder
		place.model = model
		S.labels:Set(place.pad, if done then { title = if rare then `{rare.name} {kind.name}` else kind.name, tone = kind.color, height = 5 } else nil)
	end
	local wet = (cell.wet or 0) > now
	place.prompt.ActionText = if done then S.cfg.harvest elseif S.cfg.wet > 0 and not wet then S.cfg.water else `{S.cfg.wait} {S.clock(S.rules.left(cell, now, S.cfg.dry, all))}`
	if done and not (ripe[p] or {})[tostring(i)] then
		ripe[p] = ripe[p] or {}
		ripe[p][tostring(i)] = true
		S.Ripened:Fire(p, cell.kind, i)
	elseif not done and ripe[p] then
		ripe[p][tostring(i)] = nil :: any
	end
end
local function show(p: Player, i: number?)
	local plot = of[p]
	if not plot then
		return
	end
	local mine = cells(p)
	for k = i or 1, i or #plot.places do
		draw(p, plot, k, mine[tostring(k)])
	end
end
--- Seeds somebody has for nothing, they are used before one pays.
function S:Seeds(p: Player, key: string, n: number): boolean
	assert(kinds[key], "Nothing grows that is called " .. key)
	return S.save:Update(p, function(d: any): boolean
		d.grow = d.grow or { cells = {}, seeds = {} }
		d.grow.seeds[key] = math.max(0, (d.grow.seeds[key] or 0) + n)
		return true
	end)
end
--- Puts something in at a place of the own plot. Free with a seed, else for its price.
function S:Plant(p: Player, i: number, key: string): boolean
	local plot, kind = of[p], kinds[key]
	if not plot or not kind or not plot.places[i] then
		return false
	end
	local rare = S.rules.variant(S.cfg.variants, S.effects:Factor(p, "luck"), dice:NextNumber())
	local cell = { kind = key, at = os.time(), grown = 0, wet = 0, rare = if rare then rare.key else nil }
	local function put(d: any): boolean
		d.grow = d.grow or { cells = {}, seeds = {} }
		if d.grow.cells[tostring(i)] then
			return false
		end
		d.grow.cells[tostring(i)] = cell
		return true
	end
	local had = S.save:Get(p)
	local seed = had and had.grow and (had.grow.seeds[key] or 0) > 0
	local ok = if seed or kind.price == 0
		then S.save:Update(p, function(d: any): boolean
			if seed then
				d.grow.seeds[key] -= 1
			end
			return put(d)
		end)
		else S.money:Buy(p, "Coins", kind.price, put)
	if ok then
		show(p, i)
		S.Planted:Fire(p, key, i)
	end
	return ok
end
--- Water, food or care: it grows at full speed for a while.
function S:Water(p: Player, i: number): boolean
	if S.cfg.wet <= 0 then
		return false
	end
	local now = os.time()
	local ok = S.save:Update(p, function(d: any): boolean
		local cell = d.grow and d.grow.cells[tostring(i)]
		if not cell or not kinds[cell.kind] or (cell.wet or 0) > now then
			return false
		end
		cell.grown = S.rules.grown(cell, now, S.cfg.dry)
		cell.at, cell.wet = now, now + S.cfg.wet
		return true
	end)
	if ok then
		show(p, i)
	end
	return ok
end
--- Water for everybody, like in the rain.
function S:Rain(_seconds: number?)
	for p, plot in of do
		for i in plot.places do
			S:Water(p, i)
		end
	end
end
--- Seconds until it is ripe, nil when nothing grows there.
function S:Left(p: Player, i: number): number?
	local cell = cells(p)[tostring(i)]
	return if cell and kinds[cell.kind] then S.rules.left(cell, os.time(), S.cfg.dry, whole(p, cell)) else nil
end
--- The places that can be harvested.
function S:Ripe(p: Player): { number }
	local out = {}
	for i in if of[p] then of[p].places else {} do
		if S:Left(p, i) == 0 then
			table.insert(out, i)
		end
	end
	return out
end
--- Takes what is ripe. Returns its key.
function S:Harvest(p: Player, i: number): string?
	local cell = cells(p)[tostring(i)]
	if not cell or not of[p] or S:Left(p, i) ~= 0 then
		return nil
	end
	local kind, rare = kinds[cell.kind], variant(cell.rare)
	local gives = {}
	for _, prize in kind.gives do
		table.insert(gives, { kind = prize.kind, key = prize.key, amount = prize.amount * (if rare then rare.factor else 1) })
	end
	local next = S.rules.variant(S.cfg.variants, S.effects:Factor(p, "luck"), dice:NextNumber())
	local ok = S.prizes:Give(p, gives, if rare then `{rare.name} {kind.name}` else false, function(d: any): boolean
		local now = d.grow and d.grow.cells[tostring(i)]
		if not now or now.kind ~= cell.kind or now.at ~= cell.at then
			return false
		end
		if kind.again > 0 then
			-- It goes back to an earlier stage and bears again.
			now.at, now.grown = os.time(), math.max(0, whole(p, now) - kind.again / speed(p))
			now.rare = if next then next.key else nil
		else
			d.grow.cells[tostring(i)] = nil
		end
		return true
	end)
	if not ok then
		return nil
	end
	show(p, i)
	S.rewards:Count(p, "Harvested", 1)
	S.Harvested:Fire(p, cell.kind, if rare then rare.key else nil)
	return cell.kind
end
--- Everything of a player grows quicker: factor under the name of its source, nil ends it.
function S:Faster(p: Player, source: string, factor: number?)
	faster[p] = faster[p] or {}
	faster[p][source] = factor :: any
	show(p)
end
local function choose(p: Player, i: number)
	local d = S.save:Get(p)
	local seeds = if d and d.grow then d.grow.seeds else {}
	local choices = {}
	for _, kind in S.cfg.kinds do
		local n = seeds[kind.key] or 0
		table.insert(choices, { key = kind.key, text = `{kind.name}, {if n > 0 then `{n} x` else S.short(kind.price)}, {S.clock(kind.seconds)}`, icon = kind.icon, color = kind.color })
	end
	S.card:Show(p, "grow", { place = "middle", title = S.cfg.ask, choices = choices, close = true }, function(who: Player, key: string): boolean
		S.card:Hide(who, "grow")
		return S:Plant(who, i, key)
	end)
end
local function press(p: Player, plot: Plot, i: number)
	if plot.owner ~= p then
		S.kit:Say(p, S.cfg.others)
		return
	end
	local left = S:Left(p, i)
	if not left then
		choose(p, i)
	elseif left == 0 then
		S:Harvest(p, i)
	else
		S:Water(p, i)
	end
end
local function sign(plot: Plot)
	local who = plot.owner
	S.labels:Set(plot.sign, { title = if who then (S.cfg.owner:gsub("{name}", (who.DisplayName:gsub("%%", "%%%%")))) else S.cfg.free, height = 3 })
end
local function claim(p: Player)
	if of[p] then
		return
	end
	for _, plot in plots do
		if not plot.owner then
			plot.owner, of[p] = p, plot
			sign(plot)
			show(p)
			return
		end
	end
	if not told[p] then
		told[p] = true
		S.kit:Say(p, S.cfg.none)
	end
end
--- The plot of somebody: {owner, places}, nil when they have none.
function S:Plot(p: Player): any
	return of[p]
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/growing"]
	S.clock, S.short = ctx.shared["core/kit"].clock, ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.models = ctx.systems["world/models"]
	S.effects = ctx.systems["core/effects"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	S.labels = ctx.systems["ui/labels"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Planted, S.Ripened, S.Harvested = signal.new(), signal.new(), signal.new()
	for _, kind in cfg.kinds do
		assert(#kind.looks > 0, `{kind.key} has no looks`)
		kinds[kind.key] = kind
	end
	S.rewards:Track("Harvested")
	S.prizes:Kind("seed", function(p: Player, key: string, n: number): boolean
		return kinds[key] ~= nil and S:Seeds(p, key, n)
	end)
	local workers = ctx.systems["npc/workers"]
	if workers then
		workers:Job("harvest", function(p: Player): boolean
			local i = S:Ripe(p)[1]
			return i ~= nil and S:Harvest(p, i) ~= nil
		end)
	end
	Players.PlayerRemoving:Connect(function(p)
		local plot = of[p]
		of[p], faster[p], ripe[p], told[p] = nil, nil, nil, nil
		if plot then
			plot.owner = nil
			for i, place in plot.places do
				S.labels:Set(place.pad, nil)
				draw(nil, plot, i, nil)
			end
			sign(plot)
		end
	end)
end
function S:Start()
	for n, one in S.cfg.plots do
		local spot = S.kit:Spot(one.spot) * CFrame.Angles(0, math.rad(one.turn), 0)
		local plot: Plot = { spot = spot, cfg = one, places = {}, sign = nil :: any, owner = nil }
		for i = 1, one.columns * one.rows do
			local off: Vector3 = S.rules.place(i, one.columns, one.rows, one.gap)
			local ground: Vector3 = S.kit:Ground((spot * CFrame.new(off)).Position)
			local at = CFrame.new(ground) * spot.Rotation
			local pad = S.kit:Part(`Plot{n}_{i}`, Vector3.new(one.size, 0.5, one.size), at * CFrame.new(0, 0.15, 0), Color3.fromHex(S.cfg.bed))
			if one.model ~= "" then
				S.kit:Make(one.model, at, 1, false)
				pad.Transparency = 1
			else
				pad.Material = Enum.Material.Ground
			end
			local place: Place = { at = at * CFrame.new(0, 0.4, 0), pad = pad, prompt = nil, model = nil, seen = "" }
			place.prompt = S.zones:Prompt(pad, S.cfg.plant, function(p: Player)
				press(p, plot, i)
			end, math.max(7, one.size + 3), 0)
			plot.places[i] = place
		end
		plot.sign = S.kit:Part("PlotSign" .. n, Vector3.new(4, 1.4, 0.3), spot * CFrame.new(0, 2.6, -(one.rows / 2) * one.gap - 1), Color3.fromHex(S.cfg.bed))
		sign(plot)
		table.insert(plots, plot)
	end
	S.kit:Every(1, function()
		for _, p in Players:GetPlayers() do
			if S.save:Get(p) then
				claim(p)
				show(p)
			end
		end
	end)
end
return S
