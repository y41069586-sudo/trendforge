--!strict
-- Plays what surrounds the mechanic: goods with an effect, goals, the daily gift,
-- codes, timed events, trading and the opening flight. Every reward is tried
-- twice, because the second time must give nothing.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local finds = require("./check-finds")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local evidence: { [string]: any } = {}
world.boot()
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(shared:FindFirstChild("Config"))
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local p, q = world.join(spawn), world.join(spawn)
world.enter({ p, q })
world.run(1)
local bus = shared:FindFirstChild("RisebrickBus")
local serial = 0
-- Sends a request the way the client does and reports whether it was accepted.
local function ask(who: any, topic: string, data: any): boolean
	serial += 1
	world.run(0.35)
	local before = #world.sent
	bus.OnServerEvent.fire(who, serial, topic, data)
	world.run(0.1)
	for i = before + 1, #world.sent do
		local m = world.sent[i]
		if m.player == who and m.args[1] == serial then
			return m.args[2] == true
		end
	end
	error("No answer to " .. topic)
end
local function coins(who: any): number
	return who:GetAttribute("Coins") or 0
end
local save, money = world.system("core/save"), world.system("economy/currency")
local function rich(who: any, n: number)
	assert(money:Grant(who, "Coins", n, function()
		return true
	end), "Coins cannot be granted")
end

-- A new level pays an exact sum at any time. What it paid is counted on its
-- own, so everything else can still be checked to the coin.
local levelled: { [any]: number } = {}
if config.systems["player/levels"] then
	world.system("player/levels").Up:Connect(function(who, _, _, n)
		levelled[who] = (levelled[who] or 0) + n
	end)
end
local rewards = config.systems["economy/rewards"]
if rewards then
	if #rewards.days > 0 then
		local had = coins(p)
		assert(ask(p, "gift", {}), "The first daily gift is refused")
		assert(coins(p) - had >= rewards.days[1], "The daily gift pays too little")
		assert(not ask(p, "gift", {}), "The daily gift can be opened twice")
		evidence.dailyGift = 1
	end
	for _, item in rewards.codes do
		local had = coins(p)
		assert(ask(p, "code", { text = " " .. item.code:lower() .. " " }), "Code refused: " .. item.code)
		assert(coins(p) - had >= item.coins, "Code pays too little: " .. item.code)
		assert(not ask(p, "code", { text = item.code }), "Code works twice: " .. item.code)
		evidence.codes = (evidence.codes or 0) + 1
	end
	if #rewards.codes > 0 then
		assert(not ask(p, "code", { text = "NOTACODE" }), "An unknown code is accepted")
	end
	local system = world.system("economy/rewards")
	-- Goals of the same kind go on counting, the second hundred starts at the first.
	local counted: { [string]: number } = {}
	for i, goal in rewards.goals do
		assert(not ask(q, "claim", { index = i }), "Goal pays before it is reached: " .. goal.label)
		local left = goal.count - (counted[goal.stat] or 0)
		if left > 1 then
			system:Count(q, goal.stat, left - 1)
			-- Paid coins count as earned by themselves, there one less says nothing.
			assert(
				goal.stat == "Earned" or not ask(q, "claim", { index = i }),
				"Goal pays one too early: " .. goal.label
			)
			left = 1
		end
		if left > 0 then
			system:Count(q, goal.stat, left)
			counted[goal.stat] = goal.count
		end
		local had = coins(q)
		assert(ask(q, "claim", { index = i }), "Goal cannot be claimed: " .. goal.label)
		assert(coins(q) - had >= goal.coins, "Goal pays too little: " .. goal.label)
		assert(not ask(q, "claim", { index = i }), "Goal pays twice: " .. goal.label)
		evidence.goals = (evidence.goals or 0) + 1
	end
end

local perks = config.systems["player/perks"]
local shop = config.systems["economy/shop"]
if perks and shop then
	local body = p.Character:FindFirstChildOfClass("Humanoid")
	local gym = config.systems["player/stride"] and world.system("player/training")
	local steps = if gym then gym:Factor(p) else 1
	local pace, factor = body.WalkSpeed, money:Factor(p, "Coins")
	local best = { speed = 1, coins = 1 }
	local effects: { [string]: any } = {}
	for _, u in perks.upgrades do
		effects[u.key] = u
	end
	local paid = 0
	money.Paid:Connect(function(_, _, price)
		paid = price
	end)
	local stall = world.workspace:FindFirstChild("Stall_P0", true)
	stall = stall and stall.Parent
	for i, offer in shop.offers do
		if offer.kind ~= "upgrade" then
			continue
		end
		local effect = assert(effects[offer.key], "Nothing happens after buying " .. offer.label)
		if stall then
			-- With a counter on the map everything is taken from there.
			local spot = assert(stall:FindFirstChild("Stall_P" .. i + 1), "No place on the counter for " .. offer.label)
			assert(stall:FindFirstChild("Ware" .. i), "Nothing to see on the counter: " .. offer.label)
			-- In front of the counter, where a customer stands.
			local look = (stall:FindFirstChild("Stall_P0") :: any).CFrame.LookVector
			world.move(p, r.CFrame.new(spot.Position + r.Vector3.new(look.X * 4, -0.6, look.Z * 4)))
			money:Buy(p, "Coins", coins(p), function()
				return true
			end)
			paid = 0
			local before = levelled[p] or 0
			assert(world.use(p, spot), "The counter is out of reach: " .. offer.label)
			assert(paid == 0 and coins(p) == (levelled[p] or 0) - before, "The counter gives goods away: " .. offer.label)
			rich(p, offer.price)
			world.use(p, spot)
			evidence.takenFromCounter = (evidence.takenFromCounter or 0) + 1
		else
			rich(p, offer.price)
			assert(ask(p, "buy", { index = i }), "Cannot be bought: " .. offer.label)
		end
		assert(paid == offer.price, "Costs nothing: " .. offer.label)
		assert(not ask(p, "buy", { index = i }), "Can be bought twice: " .. offer.label)
		if effect.effect == "trail" then
			assert(p.Character.PrimaryPart:FindFirstChild("PerkTrail"), "No trail after buying " .. offer.label)
		else
			best[effect.effect] = math.max(best[effect.effect] or 0, effect.value)
			if effect.effect == "speed" and gym then
				assert(math.abs(gym:Factor(p) / steps - best.speed) < 0.01, "Steps do not count more: " .. offer.label)
			elseif effect.effect == "speed" then
				assert(math.abs(body.WalkSpeed - pace * best.speed) < 0.01, "Speed does not change: " .. offer.label)
			elseif effect.effect == "coins" then
				assert(math.abs(money:Factor(p, "Coins") / factor - best.coins) < 0.01, "Income does not change: " .. offer.label)
			end
		end
		evidence.upgradesBought = (evidence.upgradesBought or 0) + 1
	end
	local nursery = world.system("economy/collection")
	local grows = nursery and (nursery.cfg.growSeconds or 0) > 0
	for _, product in perks.products do
		save:Update(q, function(d)
			if product.ripen and grows then
				d.pen = { ["1"] = { kind = 1, born = 1e12 } }
			end
			d.credits = d.credits or {}
			d.credits[product.key] = (d.credits[product.key] or 0) + 1
			return true
		end)
		local had, lucky = coins(q), save:Get(q).lucky or 0
		assert(product.coins > 0 or product.lucky > 0 or product.ripen, "A purchase gives nothing: " .. product.key)
		if product.ripen then
			assert(grows, "Nothing grows, so this gives nothing: " .. product.key)
			assert(nursery:Young(q), "The test find is already grown")
		end
		local credited = world.system("monetization/products").Credited
		credited:Fire(q, product.key)
		credited:Fire(q, product.key)
		world.run(0.05)
		local gained = coins(q) - had
		assert(gained >= product.coins and (product.coins == 0 or gained < product.coins * 2), "A purchase is not credited exactly once: " .. product.key)
		assert((save:Get(q).lucky or 0) - lucky == product.lucky, "Lucky launches are not credited exactly once: " .. product.key)
		if product.ripen then
			assert(not nursery:Young(q), "Nothing grows up after buying " .. product.key)
			save:Update(q, function(d)
				d.pen = {}
				return true
			end)
			nursery:Redraw(q)
		end
		evidence.products = (evidence.products or 0) + 1
	end
end

-- Rolling: what is drawn is kept, worn and pays, nobody draws faster than allowed
-- and the lucky roll comes when the window says so.
local draws = config.systems["economy/rolls"]
if draws then
	local system = world.system("economy/rolls")
	local function roll(): boolean
		world.skip(draws.rest)
		if draws.price > 0 then
			rich(q, draws.price)
		end
		return ask(q, "roll", {})
	end
	assert(not ask(q, "wear", { key = "nobody has this" }), "Something can be worn that nobody found")
	assert(roll(), "The first roll is refused")
	assert(not ask(q, "roll", {}), "One can roll without a rest")
	local first = save:Get(q).rolls
	assert(first.count == 1 and first.wears, "The first find is not put on")
	local rarest = system.list[1]
	if not first.found[rarest.key] then
		assert(not ask(q, "wear", { key = rarest.key }), "Something can be worn that was not found")
	end
	for _ = 2, 12 do
		assert(roll(), "A roll is refused after the rest")
	end
	local after = save:Get(q).rolls
	assert(after.count == 12, "Rolls are counted wrong")
	local all, best = 0, nil
	for key, n in after.found do
		all += n
		local kind = system.rules.find(system.list, key)
		best = if not best or kind.odds > best.odds then kind else best
	end
	assert(all == 12, "A find is missing in the book")
	assert(after.wears == best.key, "The rarest find is not worn")
	assert(money:Factor(q, "Coins") >= math.min(best.coins, 10) - 0.01, "What is worn does not pay")
	-- Back to plain earnings, what follows counts to the coin.
	money:Boost(q, "rolls", 1)
	evidence.rolls = after.count
end

-- Day, night and weather: every phase is announced, does what it says and ends.
local day = config.systems["world/cycle"]
if day then
	local system = world.system("world/cycle")
	local light = world.game:GetService("Lighting")
	local soon = 0
	system.Soon:Connect(function()
		soon += 1
	end)
	local seen: { [string]: number } = {}
	for _ = 1, #day.phases do
		local phase = system:Now()
		assert(shared:GetAttribute("Phase") == phase.name, "The phase has no name: " .. phase.name)
		world.run(day.pass + 1)
		if money then
			assert(money:Factor(q, "Coins") >= math.min(phase.coins, 10) - 0.01, "The phase does not raise income: " .. phase.name)
		end
		seen[phase.look] = light.ClockTime
		assert(system:Left() > 0 and system:Left() <= phase.seconds, "The phase has no end: " .. phase.name)
		local had = soon
		local wait = 0
		while system:Now() == phase do
			world.run(5)
			wait += 5
			assert(wait <= phase.seconds + 10, "The phase does not end: " .. phase.name)
		end
		assert(soon > had, "Nobody is told what comes after " .. phase.name)
		assert(math.abs((shared:GetAttribute("PhaseEnds") - world.workspace:GetServerTimeNow()) - system:Left()) < 6, "The sign shows a wrong time")
		evidence.phases = (evidence.phases or 0) + 1
	end
	local different = {}
	for _, hour in seen do
		different[math.floor(hour * 10)] = true
	end
	assert(next(different) ~= nil and next(different, next(different)) ~= nil, "The sky looks the same all day")
	-- The checks below count to the coin and begin at the first phase.
	while system:Now() ~= day.phases[1] do
		system:Skip()
		world.run(1)
	end
end

local events = config.systems["core/events"]
if events then
	local system = world.system("core/events")
	local cycle = events.every * 60
	local seen = 0
	for _ = 1, #events.list do
		local clock = world.workspace
		local waited = 0
		if not system:Now() then
			-- Announced on screen, so it has to begin exactly then.
			local pause = shared:GetAttribute("EventNext") - math.floor(clock:GetServerTimeNow())
			assert(pause <= cycle + 1, "The next event is announced too late")
			world.skip(pause - 3)
			assert(not system:Now(), "The event begins before its time")
		end
		while not system:Now() do
			world.run(1)
			waited += 1
			assert(waited <= 6, "No event begins")
		end
		local event = system:Now()
		assert(shared:GetAttribute("EventName") == event.name, "The running event has no name")
		world.run(1)
		if event.effect == "coins" then
			assert(money:Factor(q, "Coins") >= math.min(event.factor, 10) - 0.01, "The event does not raise income")
		elseif event.effect == "luck" then
			assert(
				config.systems["economy/collection"] or config.systems["economy/rolls"],
				"The event brings luck where nothing is drawn: " .. event.name
			)
			for _, id in { "economy/collection", "economy/rolls" } do
				assert(not config.systems[id] or world.system(id).luck == event.factor, "The event brings no luck to " .. id)
			end
		else
			assert(world.system("player/training").boost == event.factor, "The event brings no power")
		end
		world.skip(shared:GetAttribute("EventEnds") - math.floor(clock:GetServerTimeNow()) - 3)
		assert(system:Now() == event, "The event ends before its time")
		world.run(6)
		assert(not system:Now() and not shared:GetAttribute("EventName"), "The event does not end")
		seen += 1
	end
	assert(money:Factor(q, "Coins") < 1.01, "Income stays raised after the event")
	evidence.events = seen
end

if config.systems["economy/trade"] then
	local pens = world.system("economy/collection")
	local function fill(who: any, kinds: { number })
		save:Update(who, function(d)
			d.pen = {}
			for i, kind in kinds do
				d.pen[tostring(i)] = { kind = kind }
			end
			return true
		end)
		pens:Redraw(who)
	end
	local function pen(who: any): string
		local d = save:Get(who)
		local list = {}
		for i = 1, 60 do
			local find = d.pen[tostring(i)]
			if find then
				table.insert(list, find.kind)
			end
		end
		table.sort(list)
		return table.concat(list, ",")
	end
	local function version(who: any): number
		for i = #world.sent, 1, -1 do
			local m = world.sent[i]
			if m.player == who and m.args[1] == "trade" and m.args[2].version then
				return m.args[2].version
			end
		end
		error("No trade is shown")
	end
	fill(p, { 1, 2 })
	fill(q, { 3 })
	assert(ask(p, "trade.ask", { user = q.UserId }), "Asking is refused")
	assert(not ask(p, "trade.ready", { version = 1 }), "Confirming works without a trade")
	assert(ask(q, "trade.ask", { user = p.UserId }), "Accepting is refused")
	assert(ask(p, "trade.put", { index = 2, on = true }) and ask(q, "trade.put", { index = 1, on = true }), "Offering is refused")
	assert(not ask(p, "trade.put", { index = 9, on = true }), "A find that is not there can be offered")
	world.run(4)
	assert(ask(p, "trade.ready", { version = version(p) }), "Confirming is refused")
	local old = version(q)
	assert(ask(q, "trade.put", { index = 1, on = false }), "Taking back is refused")
	assert(not ask(q, "trade.ready", { version = old }), "An old offer can be confirmed")
	assert(ask(q, "trade.put", { index = 1, on = true }), "Offering again is refused")
	assert(pen(p) == "1,2" and pen(q) == "3", "Finds move before both agree")
	world.run(4)
	assert(ask(q, "trade.ready", { version = version(q) }), "The second offer cannot be confirmed")
	assert(pen(p) == "1,2", "One confirmation is enough")
	assert(ask(p, "trade.ready", { version = version(p) }), "The deal cannot be closed")
	assert(pen(p) == "1,3" and pen(q) == "2", "The finds were not exchanged")
	-- Leaving in the middle takes nothing along.
	assert(ask(q, "trade.ask", { user = p.UserId }) and ask(p, "trade.ask", { user = q.UserId }), "A second trade is refused")
	assert(ask(q, "trade.put", { index = 1, on = true }), "Offering is refused the second time")
	world.leave(q)
	world.run(1)
	assert(pen(p) == "1,3", "A trade with somebody who left changes a pen")
	evidence.trades = 1
end

finds(world, config, evidence, r, levelled)

local scenes = config.systems["camera/sequence"]
if scenes and scenes.playOnJoin ~= "" then
	for _, scene in scenes.cutscenes do
		if scene.name == scenes.playOnJoin then
			evidence.openingShots, evidence.openingSeconds = #scene.shots, 0
			for _, shot in scene.shots do
				evidence.openingSeconds += shot.duration
			end
		end
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
assert(#world.warnings == 0, tostring(world.warnings[1]))
print("RISEBRICK_EXTRAS " .. serde.encode("json", evidence))
