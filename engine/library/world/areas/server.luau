--!strict
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local S = {} :: any
local load: { [Player]: number } = {}
local locks: { { id: string, name: string, price: number } } = {}
local names: { [string]: string } = {}
type Stage = { part: BasePart, level: number, clear: number, solid: boolean }
local ship: (BasePart) -> ()
local spots: { [string]: { BasePart } } = { collect = {}, sell = {}, shop = {}, unlock = {} }

local function profile(p: Player)
	return S.save:Get(p)
end
local function bagLevel(d: any): number
	return d.bag or 0
end
local function hasUnlocked(d: any, id: string): boolean
	return d.unlocked ~= nil and d.unlocked[id] == true
end
local extra: { [Player]: number } = {}
-- Units on top of the bag a player bought here, for passes.
function S:Room(p: Player, units: number)
	extra[p] = units
end
local function capacity(p: Player, d: any): number
	return S.rules.capacity(bagLevel(d), S.cfg) + (extra[p] or 0)
end
function S:Open(p: Player, id: string): boolean
	local d = profile(p)
	return d ~= nil and hasUnlocked(d, id)
end

-- The nearest place of a kind that can be used right now.
local function nearest(p: Player, kind: string, id: string?): Vector3?
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not root or not root:IsA("BasePart") then
		return nil
	end
	local best: Vector3? = nil
	local reach = math.huge
	for _, part in spots[kind] or {} do
		local prompt = part:FindFirstChildOfClass("ProximityPrompt")
		local free = prompt ~= nil and prompt.Enabled
		if kind == "unlock" then
			free = id ~= nil and part.Parent ~= nil and part.Parent.Name == id
		end
		local distance = (part.Position - root.Position).Magnitude
		if free and distance < reach then
			best, reach = part.Position, distance
		end
	end
	return best
end

local function refresh(p: Player)
	local d = profile(p)
	if not d then
		return
	end
	local lock: any = nil
	for _, l in locks do
		local open = hasUnlocked(d, l.id)
		p:SetAttribute("Open_" .. l.id, open)
		if not open and not lock then
			lock = l
		end
	end
	local step, why, pad = S.tycoon:Goal(p)
	local objective, hint, kind = S.rules.goal({
		collect = names.collect ~= nil,
		sell = names.sell,
		shop = names.shop,
		plot = names.plot and { title = step, hint = why, ready = pad ~= nil, price = S.tycoon:Price(p) },
		unlock = lock and lock.name,
		unlockPrice = lock and lock.price or 0,
		resource = S.cfg.resource,
		load = load[p] or 0,
		capacity = capacity(p, d),
		coins = S.money:Balance(p, "Coins") or 0,
		bagPrice = S.rules.bagPrice(bagLevel(d), S.cfg),
	})
	p:SetAttribute("Bag", if names.collect then load[p] or 0 else nil)
	-- Something new to discover is more urgent than the round one walks anyway.
	if p:GetAttribute("Led") then
		return
	end
	p:SetAttribute("Objective", objective)
	p:SetAttribute("Hint", hint)
	p:SetAttribute("GoalAt", if kind == "plot" then pad else nearest(p, kind, lock and lock.id))
end

local function node(part: BasePart, amount: number, area: string?)
	-- Goods made of several parts vanish and come back as one.
	local bits: { BasePart } = { part }
	for _, other in (part.Parent :: Instance):GetChildren() do
		if other:IsA("BasePart") and other.Name:match("^" .. part.Name .. "_Bit%d+$") then
			table.insert(bits, other)
		end
	end
	local function show(on: boolean)
		for _, bit in bits do
			bit.Transparency = if on then 0 else 1
		end
		part.CanCollide = on
	end
	local prompt: ProximityPrompt
	prompt = S.zones:Prompt(part, "Collect", function(p: Player)
		local d = profile(p)
		if not d or (area and not hasUnlocked(d, area)) then
			return
		end
		local total, taken = S.rules.take(load[p] or 0, amount, capacity(p, d))
		if taken == 0 then
			S.Full:Fire(p)
			return
		end
		load[p] = total
		prompt.Enabled = false
		show(false)
		S.Collected:Fire(p, taken)
		refresh(p)
		task.delay(S.cfg.respawn, function()
			show(true)
			prompt.Enabled = true
		end)
	end, 9, 0.25)
end

local function sell(part: BasePart)
	S.zones:Prompt(part, "Sell", function(p: Player)
		local n = load[p] or 0
		if n > 0 and S.money:Earn(p, "Coins", n * S.cfg.value) then
			load[p] = 0
			S.Sold:Fire(p, n * S.cfg.value)
			refresh(p)
		end
	end, 10, 0)
end

local function shop(part: BasePart)
	S.zones:Prompt(part, "Bigger bag", function(p: Player)
		local d = profile(p)
		if not d then
			return
		end
		local level = bagLevel(d)
		S.money:Buy(p, "Coins", S.rules.bagPrice(level, S.cfg), function(draft)
			if bagLevel(draft) ~= level then
				return false
			end
			draft.bag = level + 1
			return true
		end)
		refresh(p)
	end, 10, 0.2)
end

local function unlock(m: Instance, id: string, price: number)
	S.zones:Prompt(m:WaitForChild("Price"), `Open for {price} coins`, function(p: Player)
		local bought = S.money:Buy(p, "Coins", price, function(draft)
			draft.unlocked = draft.unlocked or {}
			if draft.unlocked[id] then
				return false
			end
			draft.unlocked[id] = true
			return true
		end)
		if bought then
			S.Unlocked:Fire(p, id)
		end
		refresh(p)
	end, 12, 0.4)
	for _, part in m:GetChildren() do
		if part:IsA("BasePart") and part.Name:match("^Rare%d+$") then
			node(part, 5, id)
		end
	end
end

local plots: { [BasePart]: { Stage } } = {}
local function plot(m: Instance, tycoon: any)
	local function get(name: string): BasePart
		return m:WaitForChild(name) :: BasePart
	end
	local outlet, belt, vault = get("Outlet"), get("Belt"), get("Vault")
	tycoon:Plot(get("Claim"), get("Upgrade"), get("Rebirth"), outlet)
	local way = vault.Position - outlet.Position
	local direction = Vector3.new(way.X, 0, way.Z)
	S.movers:Belt(belt, direction.Unit * 9)
	local stages: { Stage } = {}
	for _, part in m:GetChildren() do
		local level = tonumber(part.Name:match("^Stage(%d+)_"))
		if level and part:IsA("BasePart") then
			table.insert(stages, { part = part, level = level, clear = part.Transparency, solid = part.CanCollide })
		end
	end
	plots[outlet] = stages
end
local function show(stages: { Stage }, count: number)
	for _, s in stages do
		local visible = s.level <= count
		s.part.Transparency = if visible then s.clear else 1
		s.part.CanCollide = visible and s.solid
	end
end

-- One piece of goods on its way from the outlet to the vault. Every machine that
-- is already built leaves its mark on it.
local work: { [string]: (Part) -> () } = {
	Press = function(p)
		p.Size = Vector3.new(2.6, 1.1, 2.6)
	end,
	Saw = function(p)
		p.Size *= Vector3.new(0.6, 1, 1)
	end,
	Cooler = function(p)
		p.Material = Enum.Material.Glass
		p.Color = Color3.fromRGB(168, 226, 245)
	end,
	Paint = function(p)
		p.Color = Color3.fromHSV(math.random(), 0.65, 1)
		p.Material = Enum.Material.SmoothPlastic
	end,
	Oven = function(p)
		p.Material = Enum.Material.Neon
	end,
	Pack = function(p)
		p.Size = Vector3.one * 2.4
		p.Color = Color3.fromRGB(202, 160, 106)
		p.Material = Enum.Material.Cardboard
	end,
}
function ship(outlet: BasePart)
	local m = outlet.Parent :: Instance
	local vault, belt = m:FindFirstChild("Vault") :: BasePart, m:FindFirstChild("Belt") :: BasePart
	local height = belt.Position.Y + belt.Size.Y / 2 + 1
	local start = Vector3.new(outlet.Position.X, height, outlet.Position.Z)
	local ending = Vector3.new(vault.Position.X, height, vault.Position.Z)
	local way = ending - start
	local stops: { { at: number, name: string } } = {}
	for _, part in m:GetChildren() do
		local name = part.Name:match("^Stage%d+_(%a+)$")
		if name and work[name] and part:IsA("BasePart") and part.Transparency < 0.5 then
			table.insert(stops, { at = (part.Position - start):Dot(way.Unit), name = name })
		end
	end
	table.sort(stops, function(a: any, b: any)
		return a.at < b.at
	end)
	table.insert(stops, { at = way.Magnitude, name = "" })
	local goods = Instance.new("Part")
	goods.Name = "Goods"
	goods.Size = Vector3.one * 1.9
	goods.Color = Color3.fromRGB(185, 176, 160)
	goods.Material = Enum.Material.Slate
	goods.Anchored = true
	goods.CanCollide = false
	goods.CanQuery = false
	goods.Position = start
	goods.Parent = m
	local done = 0
	for _, stop in stops do
		local time = math.max(0.05, (stop.at - done) / 9)
		TweenService:Create(goods, TweenInfo.new(time, Enum.EasingStyle.Linear), { Position = start + way.Unit * stop.at }):Play()
		task.wait(time)
		done = stop.at
		if work[stop.name] then
			work[stop.name](goods)
		end
	end
	goods:Destroy()
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/areas"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.movers = ctx.systems["world/movers"]
	S.tycoon = ctx.systems["economy/tycoon"]
	S.Full = ctx.shared["core/signal"].new()
	S.Collected = ctx.shared["core/signal"].new()
	S.Sold = ctx.shared["core/signal"].new()
	S.Unlocked = ctx.shared["core/signal"].new()
	local map = workspace:WaitForChild("Map")
	for _, r in (if ctx.world and ctx.world.site then ctx.world.rooms else {}) do
		if r.id == cfg.sealed then
			continue
		end
		local m = map:WaitForChild(r.id)
		local role = r.area.role
		names[role] = names[role] or r.sign or r.id
		if role == "collect" then
			for _, part in m:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Node%d+$") then
					table.insert(spots.collect, part)
					node(part, 1, nil)
				end
			end
		elseif role == "sell" then
			table.insert(spots.sell, m:WaitForChild("Sell") :: BasePart)
			sell(spots.sell[#spots.sell])
		elseif role == "shop" and m:FindFirstChild("Counter") then
			table.insert(spots.shop, m:FindFirstChild("Counter") :: BasePart)
			shop(spots.shop[#spots.shop])
		elseif role == "unlock" then
			local price = S.rules.unlockPrice(#locks + 1, cfg)
			table.insert(locks, { id = r.id, name = r.sign or r.id, price = price })
			table.insert(spots.unlock, m:WaitForChild("Price") :: BasePart)
			unlock(m, r.id, price)
		elseif role == "plot" then
			plot(m, S.tycoon)
		elseif role == "finish" and m:FindFirstChild("Finish") then
			S.zones:Prompt(m:FindFirstChild("Finish"), "Back to the start", function(p: Player)
				local home = map:FindFirstChild(ctx.world.spawn)
				local point = home and home:FindFirstChild("Waypoint")
				if p.Character and point and point:IsA("BasePart") then
					p.Character:PivotTo(point.CFrame)
				end
			end, 8, 0.6)
		end
	end
	S.tycoon.Dropped:Connect(function(_, outlet: BasePart)
		if not plots[outlet] then
			return
		end
		task.spawn(ship, outlet)
	end)
	S.save.Ready:Connect(refresh)
	Players.PlayerRemoving:Connect(function(p)
		load[p] = nil
		extra[p] = nil
	end)
end

function S:Start()
	while true do
		for outlet, stages in plots do
			local p = S.tycoon:Owner(outlet)
			local d = p and profile(p)
			show(stages, if d then S.rules.stage(d.level or 1, S.tycoon.cfg.levels, 5) else 1)
		end
		for _, p in Players:GetPlayers() do
			refresh(p)
		end
		task.wait(1)
	end
end
return S
