--!strict
local Players = game:GetService("Players")
local S = {} :: any
local load: { [Player]: number } = {}
local owned: { [Player]: boolean } = {}
local locks: { { id: string, name: string, price: number } } = {}
local names: { [string]: string } = {}

local function profile(p: Player)
	return S.save:Get(p)
end
local function bagLevel(d: any): number
	return d.bag or 0
end
local function hasUnlocked(d: any, id: string): boolean
	return d.unlocked ~= nil and d.unlocked[id] == true
end
function S:Open(p: Player, id: string): boolean
	local d = profile(p)
	return d ~= nil and hasUnlocked(d, id)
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
	local objective, hint = S.rules.goal({
		collect = names.collect ~= nil,
		sell = names.sell,
		shop = names.shop,
		plot = names.plot ~= nil,
		owned = owned[p],
		unlock = lock and lock.name,
		unlockPrice = lock and lock.price or 0,
		resource = S.cfg.resource,
		load = load[p] or 0,
		capacity = S.rules.capacity(bagLevel(d), S.cfg),
		coins = S.money:Balance(p, "Coins") or 0,
		bagPrice = S.rules.bagPrice(bagLevel(d), S.cfg),
	})
	p:SetAttribute("Bag", if names.collect then load[p] or 0 else nil)
	p:SetAttribute("Objective", objective)
	p:SetAttribute("Hint", hint)
end

local function node(part: BasePart, amount: number, area: string?)
	local prompt: ProximityPrompt
	prompt = S.zones:Prompt(part, "Collect", function(p: Player)
		local d = profile(p)
		if not d or (area and not hasUnlocked(d, area)) then
			return
		end
		local total, taken = S.rules.take(load[p] or 0, amount, S.rules.capacity(bagLevel(d), S.cfg))
		if taken == 0 then
			return
		end
		load[p] = total
		prompt.Enabled = false
		part.Transparency = 1
		part.CanCollide = false
		S.Collected:Fire(p, taken)
		refresh(p)
		task.delay(S.cfg.respawn, function()
			part.Transparency = 0
			part.CanCollide = true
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

local plots: { [BasePart]: { Instance } } = {}
local function plot(m: Instance, tycoon: any)
	local function get(name: string): BasePart
		return m:WaitForChild(name) :: BasePart
	end
	local outlet, belt, vault = get("Outlet"), get("Belt"), get("Vault")
	tycoon:Plot(get("Claim"), get("Upgrade"), get("Rebirth"), outlet)
	local way = vault.Position - outlet.Position
	local direction = Vector3.new(way.X, 0, way.Z)
	S.movers:Belt(belt, direction.Unit * 9)
	local stages: { Instance } = {}
	for _, part in m:GetChildren() do
		if part.Name:match("^Stage%d+_") then
			table.insert(stages, part)
		end
	end
	plots[outlet] = stages
end
local function show(stages: { Instance }, count: number)
	for _, part in stages do
		local visible = (tonumber(part.Name:match("^Stage(%d+)_")) or 1) <= count
		if part:IsA("BasePart") then
			part.Transparency = if visible then 0 else 1
			part.CanCollide = visible and not part.Name:match("Window")
		end
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/areas"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.movers = ctx.systems["world/movers"]
	S.tycoon = ctx.systems["economy/tycoon"]
	S.Collected = ctx.shared["core/signal"].new()
	S.Sold = ctx.shared["core/signal"].new()
	S.Unlocked = ctx.shared["core/signal"].new()
	local map = workspace:WaitForChild("Map")
	for _, r in (if ctx.world and ctx.world.site then ctx.world.rooms else {}) do
		local m = map:WaitForChild(r.id)
		local role = r.area.role
		names[role] = names[role] or r.sign or r.id
		if role == "collect" then
			for _, part in m:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Node%d+$") then
					node(part, 1, nil)
				end
			end
		elseif role == "sell" then
			sell(m:WaitForChild("Sell") :: BasePart)
		elseif role == "shop" and m:FindFirstChild("Counter") then
			shop(m:FindFirstChild("Counter") :: BasePart)
		elseif role == "unlock" then
			local price = S.rules.unlockPrice(#locks + 1, cfg)
			table.insert(locks, { id = r.id, name = r.sign or r.id, price = price })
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
		local box = Instance.new("Part")
		box.Size = Vector3.one * 1.6
		box.Color = Color3.fromRGB(255, 210, 63)
		box.Material = Enum.Material.Metal
		box.CFrame = outlet.CFrame * CFrame.new(0, 0, -1.6)
		box.Parent = outlet.Parent
		game:GetService("Debris"):AddItem(box, 6)
	end)
	S.save.Ready:Connect(refresh)
	Players.PlayerRemoving:Connect(function(p)
		load[p], owned[p] = nil, nil
	end)
end

function S:Start()
	while true do
		for outlet, stages in plots do
			local p = S.tycoon:Owner(outlet)
			local d = p and profile(p)
			if p then
				owned[p] = true
			end
			show(stages, if d then S.rules.stage(d.level or 1, S.tycoon.cfg.levels, 5) else 1)
		end
		for _, p in Players:GetPlayers() do
			refresh(p)
		end
		task.wait(1)
	end
end
return S
