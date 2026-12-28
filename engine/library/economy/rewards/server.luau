--!strict
local Players = game:GetService("Players")
local S = {} :: any
-- Counted since the last save, so a coin per second is no change per second.
local waiting: { [Player]: { [string]: number } } = {}
local pays: { [string]: number } = {}
local used: { [string]: boolean } = {}

local function today(): number
	return os.time() // 86400
end
local function publish(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	for stat in used do
		p:SetAttribute("Stat" .. stat, S.rules.value(d, waiting[p], stat))
	end
	local list = {}
	for id in d.claimed or {} do
		table.insert(list, id)
	end
	table.sort(list)
	p:SetAttribute("Claimed", table.concat(list, ","))
	if #S.cfg.days > 0 then
		local day, ready = S.rules.gift(d, today(), #S.cfg.days)
		p:SetAttribute("GiftDay", day)
		p:SetAttribute("GiftReady", ready)
	end
end
local function flush(p: Player): boolean
	local list = waiting[p]
	if not list or not next(list) then
		return true
	end
	if S.save:Update(p, function(d)
		return S.rules.add(d, list)
	end) then
		waiting[p] = {}
		return true
	end
	return false
end
-- Others count along: levels, badges and the board of the best.
function S:Track(stat: string)
	used[stat] = true
end
function S:Value(p: Player, stat: string): number
	local d = S.save:Get(p)
	return if d then S.rules.value(d, waiting[p], stat) else 0
end
function S:Count(p: Player, stat: string, amount: number)
	S.Counted:Fire(p, stat, amount)
	if used[stat] then
		waiting[p] = waiting[p] or {}
		waiting[p][stat] = (waiting[p][stat] or 0) + amount
	end
	if pays[stat] then
		S.money:Earn(p, "Coins", pays[stat] * math.max(1, math.floor(amount)))
	end
end
local function give(p: Player, coins: number, what: string, mark: (any) -> boolean): boolean
	if S.money:Grant(p, "Coins", coins, mark) then
		publish(p)
		S.Claimed:Fire(p, coins, what)
		return true
	end
	return false
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/rewards"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.systems = ctx.systems
	S.Claimed = ctx.shared["core/signal"].new()
	S.Counted = ctx.shared["core/signal"].new()
	for _, goal in cfg.goals do
		used[goal.stat] = true
	end
	for _, pay in cfg.pays do
		pays[pay.stat] = pay.coins
	end
	local codes: { [string]: number } = {}
	for _, c in cfg.codes do
		codes[S.rules.clean(c.code)] = c.coins
	end
	local net = ctx.systems["core/net"]
	net:Bind("claim", { index = { kind = "integer", min = 1, max = 24 } }, function(p: Player, data: any)
		local goal = cfg.goals[data.index]
		return goal ~= nil
			and flush(p)
			and give(p, goal.coins, "goal", function(d)
				return S.rules.claim(d, goal)
			end)
	end, true)
	net:Bind("gift", {}, function(p: Player)
		local d = S.save:Get(p)
		if not d or #cfg.days == 0 then
			return false
		end
		local day = S.rules.gift(d, today(), #cfg.days)
		return give(p, cfg.days[day], "gift", function(draft)
			return S.rules.take(draft, today(), #cfg.days)
		end)
	end, true)
	net:Bind("code", { text = { kind = "string", max = 40 } }, function(p: Player, data: any)
		local code = S.rules.clean(data.text)
		return codes[code] ~= nil and give(p, codes[code], "code", function(d)
			return S.rules.redeem(d, code)
		end)
	end, true)
	S.save.Ready:Connect(publish)
	Players.PlayerRemoving:Connect(function(p)
		flush(p)
		waiting[p] = nil
	end)
end
function S:Start()
	local function on(id: string, name: string, react: (...any) -> ())
		local system = S.systems[id]
		if system and system[name] then
			system[name]:Connect(react)
		end
	end
	local function one(stat: string)
		return function(p: Player)
			S:Count(p, stat, 1)
		end
	end
	local function all(stat: string)
		return function(won: any, list: { Player })
			for _, p in if won then list else {} do
				S:Count(p, stat, 1)
			end
		end
	end
	on("economy/currency", "Earned", function(p, _, n)
		S:Count(p, "Earned", n)
	end)
	on("economy/currency", "Paid", one("Upgrades"))
	on("world/areas", "Collected", function(p, n)
		S:Count(p, "Gathered", n)
	end)
	on("world/checkpoints", "Passed", one("Gates"))
	on("world/checkpoints", "Finished", one("Runs"))
	on("vehicle/flights", "Delivered", one("Flights"))
	on("player/launch", "Landed", one("Launches"))
	on("player/stride", "Walked", function(p, n)
		S:Count(p, "Steps", n)
	end)
	on("player/rebirth", "Reborn", one("Rebirths"))
	on("economy/collection", "Placed", function(p, _, new)
		if new then
			S:Count(p, "Finds", 1)
		end
	end)
	on("npc/foes", "Defeated", one("Defeats"))
	on("npc/foes", "Beaten", one("Bosses"))
	on("npc/hunter", "Banked", function(p, n)
		S:Count(p, "Gathered", n)
	end)
	on("npc/hunter", "Lost", one("Escapes"))
	on("npc/giant", "Escaped", one("Escapes"))
	on("world/secrets", "Found", one("Secrets"))
	on("world/secrets", "Spotted", one("Places"))
	on("core/contest", "Won", all("Wins"))
	on("core/survive", "Ended", all("Wins"))
	on("core/rules", "Fired", function(_, list)
		for _, p in list do
			S:Count(p, "Rules", 1)
		end
	end)
	local beat = 0
	while true do
		task.wait(1)
		beat += 1
		for _, p in Players:GetPlayers() do
			if beat % 60 == 0 then
				S:Count(p, "Minutes", 1)
			end
			if beat % 20 == 0 then
				flush(p)
			end
			publish(p)
		end
	end
end
return S
