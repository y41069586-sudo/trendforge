--!strict
-- Cast, bite, fight, catch. All of it is decided here, a device says only "down" and "up".
local Players = game:GetService("Players")
local S = {} :: any
type Cast = { water: any, state: string, till: number, hold: boolean, fish: any, fight: any, from: Vector3, at: Vector3, bob: Part, line: Part, sent: number }
local waters: { any } = {}
local fish: { [string]: any } = {}
local rods: { [string]: any } = {}
local casts: { [Player]: Cast } = {}
local dice = Random.new()
local function roll(): number
	return dice:NextNumber()
end
local function flat(v: Vector3): Vector3
	return v * Vector3.new(1, 0, 1)
end
local function data(p: Player): any
	local d = S.save:Get(p)
	return if d and d.fishing then d.fishing else { rods = {}, book = {} }
end
--- The heaviest of each kind in kilos.
function S:Book(p: Player): { [string]: number }
	return data(p).book
end
--- What somebody fishes with.
function S:Rod(p: Player): any
	local d = data(p)
	local best = S.cfg.rods[1]
	for _, rod in S.cfg.rods do
		if rod.price == 0 and best.price > 0 then
			best = rod
		end
	end
	return rods[d.rod or ""] or best
end
local function owns(p: Player, rod: any): boolean
	return rod.price == 0 or data(p).rods[rod.key] == true
end
local function show(p: Player)
	local rows: { any } = {}
	local now = S:Rod(p)
	for _, rod in S.cfg.rods do
		local own = owns(p, rod)
		table.insert(rows, { key = "+" .. rod.key, title = rod.name, about = rod.about, icon = rod.icon, color = rod.color, acts = { { key = "rod", text = if rod == now then S.cfg.inUse elseif own then S.cfg.use else `{S.cfg.buy} {S.short(rod.price)}`, main = rod ~= now, off = rod == now } } })
	end
	local book = S:Book(p)
	for _, one in S.cfg.fish do
		local best = book[one.key]
		table.insert(rows, { key = one.key, title = if best then one.name else S.cfg.unknown, about = if best then `{S.cfg.best}: {best} kg` else "", icon = one.icon, color = if best then one.color else "#5b6068" })
	end
	S.shelf:Fill(p, "Fishing", rows)
end
local function change(p: Player, fn: (any) -> boolean): boolean
	return S.save:Update(p, function(d: any): boolean
		d.fishing = d.fishing or { rods = {}, book = {} }
		return fn(d.fishing)
	end)
end
--- A rod for good, and into the hand.
function S:Give(p: Player, key: string): boolean
	assert(rods[key], "There is no rod " .. key)
	local ok = change(p, function(d: any): boolean
		d.rods[key], d.rod = true, key
		return true
	end)
	show(p)
	return ok
end
local function take(p: Player, key: string): boolean
	local rod = rods[key]
	if not rod then
		return false
	end
	local ok
	if owns(p, rod) then
		ok = change(p, function(d: any): boolean
			d.rod = key
			return true
		end)
	else
		ok = S.money:Buy(p, "Coins", rod.price, function(d: any): boolean
			d.fishing = d.fishing or { rods = {}, book = {} }
			d.fishing.rods[key], d.fishing.rod = true, key
			return true
		end)
	end
	show(p)
	return ok
end
local function set(p: Player, c: Cast, state: string)
	c.state = state
	p:SetAttribute("Fishing", state)
end
--- Takes the line in. why is told in Lost.
function S:Stop(p: Player, why: string?)
	local c = casts[p]
	if not c then
		return
	end
	casts[p] = nil
	c.bob:Destroy()
	c.line:Destroy()
	p:SetAttribute("Fishing", nil)
	S.kit:Grip(p, nil)
	S.net:Send(p, "fight", { on = false })
	if why and c.fish then
		S.Lost:Fire(p, c.fish.key, why)
	end
end
-- The water somebody stands at, and where the line goes in.
local function near(root: BasePart): (any, Vector3?)
	for _, one in waters do
		local off = flat(root.Position - one.at)
		if off.Magnitude <= one.cfg.radius + 12 and math.abs(root.Position.Y - one.at.Y) < 30 then
			local to = flat(root.Position + root.CFrame.LookVector * 12 - one.at)
			if to.Magnitude > one.cfg.radius * 0.9 then
				to = to.Unit * one.cfg.radius * 0.9
			end
			return one, one.at + to
		end
	end
	return nil, nil
end
local function thread(c: Cast, root: BasePart)
	local from = root.Position + root.CFrame.Rotation * Vector3.new(1.1, 3, -2.6)
	local way = c.bob.Position - from
	c.line.Size = Vector3.new(0.05, 0.05, way.Magnitude)
	c.line.CFrame = CFrame.lookAt(from + way / 2, c.bob.Position)
end
function S:Cast(p: Player): boolean
	local root = S.kit:Body(p)
	if not root or casts[p] then
		return false
	end
	local water, at = near(root)
	if not water or not at then
		S.kit:Say(p, S.cfg.nowhere)
		return false
	end
	local rod = S:Rod(p)
	local bob = S.kit:Part("Bobber", Vector3.new(0.7, 0.7, 0.7), CFrame.new(at), Color3.fromRGB(225, 70, 60))
	bob.Shape = Enum.PartType.Ball
	local line = S.kit:Part("Line", Vector3.new(0.05, 0.05, 1), CFrame.new(at), Color3.fromRGB(235, 238, 240))
	local c: Cast = { water = water, state = "wait", till = os.clock() + S.cfg.wait * (0.5 + roll()) / rod.quick, hold = false, fish = nil, fight = nil, from = root.Position, at = at, bob = bob, line = line, sent = 0 }
	casts[p] = c
	S.kit:Grip(p, rod.model)
	thread(c, root)
	set(p, c, "wait")
	return true
end
local function bite(p: Player, c: Cast)
	local may = {}
	local list = string.split(c.water.cfg.fish, " ")
	for _, one in S.cfg.fish do
		if c.water.cfg.fish == "" or table.find(list, one.key) then
			table.insert(may, one)
		end
	end
	c.fish = S.rules.draw(S.rules.chance(may, S:Rod(p).luck * S.effects:Factor(p, "luck")), roll())
	c.till = os.clock() + S.cfg.answer
	set(p, c, "bite")
	S.Bite:Fire(p, c.fish.key)
end
local function land(p: Player, c: Cast)
	local one = c.fish
	local kilos = S.rules.kilos(one, roll())
	local worth = S.rules.worth(one, kilos)
	local best = S:Book(p)[one.key]
	local gives = {}
	for _, prize in one.gives do
		table.insert(gives, { kind = prize.kind, key = prize.key, amount = if prize.kind == "coins" or prize.kind == "points" then math.max(1, math.floor(prize.amount * worth + 0.5)) else prize.amount })
	end
	local ok = S.prizes:Give(p, gives, if best then false else S.cfg.new, function(d: any): boolean
		d.fishing = d.fishing or { rods = {}, book = {} }
		d.fishing.book[one.key] = math.max(kilos, d.fishing.book[one.key] or 0)
		return true
	end)
	-- It comes out of the water in a bow and is seen for a moment.
	local root = S.kit:Body(p)
	local from = c.bob.Position
	S:Stop(p)
	if not ok then
		return
	end
	if root then
		local model = S.kit:Make(one.model, CFrame.new(from), math.clamp((kilos / math.max(one.small, 0.01)) ^ 0.2, 0.7, 2), false)
		task.spawn(function()
			for i = 1, 14 do
				local share = i / 14
				model:PivotTo(CFrame.new(from:Lerp(root.Position + Vector3.new(0, 2.5, 0), share) + Vector3.new(0, math.sin(share * math.pi) * 5, 0)) * CFrame.Angles(share * 4, share * 6, 0))
				task.wait(0.04)
			end
			task.wait(0.8)
			model:Destroy()
		end)
	end
	S.kit:Say(p, `{one.name}, {kilos} kg`)
	S.rewards:Count(p, "Caught", 1)
	show(p)
	S.Landed:Fire(p, one.key, kilos, best == nil)
end
local function beat(p: Player, c: Cast, dt: number)
	local root = S.kit:Body(p)
	if not root or flat(root.Position - c.from).Magnitude > 9 then
		S:Stop(p, "left")
		return
	end
	local now = os.clock()
	local dip = 0
	if c.state == "wait" then
		dip = math.sin(now * 2) * 0.08
		if now >= c.till then
			bite(p, c)
		end
	elseif c.state == "bite" then
		dip = -0.5 - math.abs(math.sin(now * 9)) * 0.3
		if now >= c.till then
			S.kit:Say(p, S.cfg.away)
			S:Stop(p, "late")
			return
		end
	else
		local f = c.fight
		local ends = S.rules.step(f, c.hold, dt, roll)
		if ends == "landed" then
			land(p, c)
			return
		elseif ends then
			S.kit:Say(p, if ends == "snap" then S.cfg.snap else S.cfg.away)
			S:Stop(p, ends)
			return
		end
		dip = if f.tears then -0.7 else -0.25
		local side = math.sin(now * (if f.tears then 5 else 1.6)) * (if f.tears then 2.4 else 1)
		local way = flat(root.Position - c.at)
		way = if way.Magnitude > 0.1 then way.Unit else Vector3.zAxis
		c.bob.Position = c.at + way * math.clamp(f.share, 0, 1) * 6 + Vector3.new(-way.Z, 0, way.X) * side
		if now - c.sent > 0.18 then
			c.sent = now
			S.net:Send(p, "fight", { on = true, share = f.share, strain = f.strain, tears = f.tears })
		end
	end
	c.bob.Position = Vector3.new(c.bob.Position.X, c.at.Y + dip, c.bob.Position.Z)
	thread(c, root)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/fishing"]
	S.short = ctx.shared["core/kit"].short
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.effects = ctx.systems["core/effects"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.shelf = ctx.systems["ui/shelf"]
	local signal = ctx.shared["core/signal"]
	S.Bite, S.Landed, S.Lost = signal.new(), signal.new(), signal.new()
	assert(#cfg.rods > 0 and #cfg.fish > 0, "Fishing needs a rod and something that bites")
	for _, one in cfg.fish do
		fish[one.key] = one
	end
	for _, one in cfg.rods do
		rods[one.key] = one
	end
	S.rewards:Track("Caught")
	S.prizes:Kind("rod", function(p: Player, key: string): boolean
		return rods[key] ~= nil and S:Give(p, key)
	end)
	S.net:Bind("rod", { down = { kind = "boolean" } }, function(p: Player, d: any): boolean
		local c = casts[p]
		if not c then
			return d.down and S:Cast(p)
		end
		if c.state == "bite" and d.down then
			c.fight = S.rules.fight(c.fish, S:Rod(p).power, S.cfg.fight)
			c.hold = true
			set(p, c, "fight")
		elseif c.state == "fight" then
			c.hold = d.down
		elseif d.down then
			-- Too early: the line comes in, one can cast again.
			S:Stop(p)
		end
		return true
	end)
	S.shelf:Window("Fishing", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string, act: string): any
		return act == "rod" and take(p, string.sub(row, 2))
	end)
	S.save.Ready:Connect(show)
	Players.PlayerRemoving:Connect(function(p)
		S:Stop(p, "left")
	end)
end
function S:Start()
	for _, one in S.cfg.waters do
		local at = S.kit:Spot(one.spot).Position + Vector3.new(0, one.high, 0)
		table.insert(waters, { cfg = one, at = at })
	end
	-- Whether somebody stands at a water, so the button is only there then.
	S.kit:Every(0.1, function(dt: number)
		for p, c in table.clone(casts) do
			beat(p, c, dt)
		end
	end)
	S.kit:Every(0.5, function()
		for _, p in Players:GetPlayers() do
			local root = S.kit:Body(p)
			local water = nil
			if root then
				water = near(root)
			end
			p:SetAttribute("AtWater", if water then water.cfg.key else nil)
		end
	end)
end
return S
