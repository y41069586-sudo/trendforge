--!strict
-- Gives every player a plot, keeps what they own and builds what stands there.
-- The device only ever asks: whose it is, whether it is theirs to place and
-- whether there is room is decided here.
local Players = game:GetService("Players")
local S = {} :: any
type Plot = { index: number, base: BasePart, folder: Folder, owner: Player? }
local plots: { Plot } = {}
local mine: { [Player]: Plot } = {}
local waiting: { Player } = {}
local kinds: { [string]: any } = {}
local ground = 0.4

local function homeOf(d: any): any
	if type(d.home) ~= "table" or type(d.home.things) ~= "table" or type(d.home.has) ~= "table" then
		d.home = S.rules.new()
		for _, kind in S.cfg.kinds do
			if kind.start > 0 then
				S.rules.give(d.home, kinds, kind.key, kind.start)
			end
		end
	end
	return d.home
end
local function read(p: Player): any
	local d = S.save:Get(p)
	return d and d.home
end
local function tell(p: Player)
	local home, plot = read(p), mine[p]
	if home then
		S.net:Send(p, "home", { has = home.has, things = home.things, plot = if plot then plot.index else 0, sells = S.money ~= nil })
	end
end
local function pose(plot: Plot, item: any): CFrame
	local x, z = S.rules.middle(kinds[item.kind], item, S.size, S.cfg.cell)
	return plot.base.CFrame * CFrame.new(x, plot.base.Size.Y / 2 + (if kinds[item.kind].flat then 0.02 else 0), z) * CFrame.Angles(0, math.rad(-90 * item.turn), 0)
end
local function show(plot: Plot, id: string, item: any?)
	local old = plot.folder:FindFirstChild(id) :: Model?
	if not item or not kinds[item.kind] then
		if old then
			old:Destroy()
		end
		return
	end
	local model = old
	if not model then
		local kind = kinds[item.kind]
		model = S.models:Make(kind.model, { scale = S:Scale(item.kind) })
		local made = model :: Model
		made.Name = id
		made:SetAttribute("Thing", item.kind)
		made.Parent = plot.folder
	end
	(model :: Model):PivotTo(pose(plot, item))
end
--- As large as asked for, but never larger than the cells it takes.
function S:Scale(key: string): number
	local kind = kinds[key]
	return math.min(kind.scale, math.max(kind.wide, kind.deep) * S.cfg.cell / math.max(0.1, S.models:Span(kind.model)))
end
local function claim(p: Player)
	if mine[p] or not S.save:Get(p) then
		return
	end
	for _, plot in plots do
		if not plot.owner then
			plot.owner = p
			mine[p] = plot
			local moved = 0
			S.save:Update(p, function(d)
				moved = S.rules.mend(homeOf(d), kinds, S.size)
				return true
			end)
			local home = read(p)
			for id, item in if home then home.things else {} do
				show(plot, id, item)
			end
			plot.base:SetAttribute("Owner", p.UserId)
			plot.base:SetAttribute("OwnerName", p.DisplayName)
			p:SetAttribute("Plot", plot.index)
			tell(p)
			if moved > 0 and S.notify then
				S.notify:Send(p, "Some things no longer fit. They are back in your box", "toast")
			end
			S.Claimed:Fire(p, plot.base, plot.index)
			return
		end
	end
	if not table.find(waiting, p) then
		table.insert(waiting, p)
	end
	tell(p)
end
local function release(p: Player)
	local at = table.find(waiting, p)
	if at then
		table.remove(waiting, at)
	end
	local plot = mine[p]
	mine[p] = nil
	if not plot then
		return
	end
	plot.owner = nil
	plot.folder:ClearAllChildren()
	plot.base:SetAttribute("Owner", nil)
	plot.base:SetAttribute("OwnerName", nil)
	local next_ = table.remove(waiting, 1)
	if next_ then
		claim(next_)
	end
end
-- Changes the home of a player who has a plot, then the world follows.
local function change(p: Player, fn: (any) -> (boolean, string?)): (boolean, string?)
	if not mine[p] then
		return false, "noplot"
	end
	local why: string?
	local ok = S.save:Update(p, function(d)
		local good, reason = fn(homeOf(d))
		why = reason
		return good
	end)
	if ok then
		tell(p)
		return true, nil
	end
	return false, why or "busy"
end
function S:Give(p: Player, key: string, n: number?): boolean
	local ok = S.save:Update(p, function(d)
		return S.rules.give(homeOf(d), kinds, key, n or 1)
	end)
	if ok then
		tell(p)
	end
	return ok
end
function S:Buy(p: Player, key: string): boolean
	local kind = kinds[key]
	if not kind or kind.price < 1 or not S.money then
		return false
	end
	local ok = S.money:Buy(p, "Coins", kind.price, function(d)
		return S.rules.give(homeOf(d), kinds, key, 1)
	end)
	if ok then
		tell(p)
		S.Bought:Fire(p, key)
	end
	return ok
end
function S:Place(p: Player, key: string, x: number, z: number, turn: number): (string?, string?)
	local id: string?
	local ok, why = change(p, function(home)
		local made, reason = S.rules.place(home, kinds, S.size, { kind = key, x = x, z = z, turn = turn })
		id = made
		return made ~= nil, reason
	end)
	if not ok or not id then
		return nil, why
	end
	show(mine[p], id, read(p).things[id])
	S.Placed:Fire(p, key, id)
	return id, nil
end
function S:Move(p: Player, id: string, x: number, z: number, turn: number): (boolean, string?)
	local ok, why = change(p, function(home)
		return S.rules.move(home, kinds, S.size, id, x, z, turn)
	end)
	if ok then
		show(mine[p], id, read(p).things[id])
		S.Moved:Fire(p, id)
	end
	return ok, why
end
function S:Take(p: Player, id: string): boolean
	local key: string?
	local ok = change(p, function(home)
		key = home.things[id] and home.things[id].kind
		return S.rules.take(home, id)
	end)
	if ok then
		show(mine[p], id, nil)
		S.Taken:Fire(p, key, id)
	end
	return ok
end
--- What somebody owns: things on the plot by id, has for what is in the box.
function S:Home(p: Player): any
	return read(p)
end
function S:PlotOf(p: Player): BasePart?
	return mine[p] and mine[p].base
end
--- Takes somebody to a plot, their own or the one of a friend.
function S:Visit(p: Player, whose: Player?): boolean
	local plot = mine[whose or p]
	local character = p.Character
	if not plot or not character then
		return false
	end
	character:PivotTo(plot.base.CFrame * CFrame.new(0, 3.5, plot.base.Size.Z / 2 + 4))
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.size = { wide = cfg.wide, deep = cfg.deep, most = cfg.most }
	S.rules = ctx.shared["world/placing"]
	S.save = ctx.systems["core/save"]
	S.net = ctx.systems["core/net"]
	S.models = ctx.systems["world/models"]
	S.money = ctx.systems["economy/currency"]
	S.notify = ctx.systems["ui/notify"]
	local signal = ctx.shared["core/signal"]
	S.Claimed, S.Placed, S.Moved, S.Taken, S.Bought = signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	for _, kind in cfg.kinds do
		assert(not kinds[kind.key], "world/placing: two things are called " .. kind.key)
		kinds[kind.key] = kind
	end
	local cell = { kind = "integer", min = 0, max = 200 }
	local turn = { kind = "integer", min = 0, max = 3 }
	local id = { kind = "string", max = 12 }
	local function answer(p: Player, ok: boolean, why: string?): boolean
		if not ok then
			S.net:Send(p, "homeno", { why = why or "busy" })
		end
		return ok
	end
	S.net:Bind("place", { kind = { kind = "string", max = 30 }, x = cell, z = cell, turn = turn }, function(p: Player, data: any)
		local made, why = S:Place(p, data.kind, data.x, data.z, data.turn)
		return answer(p, made ~= nil, why)
	end)
	S.net:Bind("placemove", { id = id, x = cell, z = cell, turn = turn }, function(p: Player, data: any)
		return answer(p, S:Move(p, data.id, data.x, data.z, data.turn))
	end)
	S.net:Bind("placetake", { id = id }, function(p: Player, data: any)
		return S:Take(p, data.id)
	end)
	S.net:Bind("placebuy", { kind = { kind = "string", max = 30 } }, function(p: Player, data: any)
		return S:Buy(p, data.kind)
	end, true)
	S.net:Bind("home", {}, function(p: Player)
		tell(p)
		return true
	end, true)
	S.save.Ready:Connect(claim)
	Players.PlayerRemoving:Connect(release)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local all = Instance.new("Folder")
	all.Name = "Plots"
	for i, name in S.cfg.spots do
		local spot = map:FindFirstChild("Spot_" .. name, true)
		assert(spot and spot:IsA("BasePart"), "world/placing needs the spot " .. name)
		local base = Instance.new("Part")
		base.Name = "Plot" .. i
		base.Anchored = true
		base.Size = Vector3.new(S.cfg.wide * S.cfg.cell, ground, S.cfg.deep * S.cfg.cell)
		-- A spot is where the middle of somebody is who stands there.
		base.CFrame = spot.CFrame * CFrame.new(0, ground / 2 - 3, 0)
		base.Color = Color3.fromHex(S.cfg.floor)
		base.Material = (Enum.Material :: any)[S.cfg.material]
		base.TopSurface, base.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
		base.Parent = all
		local folder = Instance.new("Folder")
		folder.Name = "Things" .. i
		folder.Parent = all
		plots[i] = { index = i, base = base, folder = folder, owner = nil }
	end
	all.Parent = workspace
	for _, p in Players:GetPlayers() do
		claim(p)
	end
end
return S
