--!strict
-- Plays the whole hunt: things out of the first maze, the gates open one after
-- the other. One tester runs away, one stands still, a third tries to cheat.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local flights = require("./flee")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local evidence: { [string]: any } = {}
world.boot()
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(shared:FindFirstChild("Config"))
local cfg = config.systems["npc/hunter"]
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local p, q = world.join(spawn), world.join(spawn)
local client = clients.attach(world, p)
world.run(1)
world.enter({ p, q })
world.run(1)
client.click("PLAY")
client.settle()
local hunter = world.system("npc/hunter")
local rules = hunter.rules
local bus = shared:FindFirstChild("RisebrickBus")
local serial = 0
-- Only the second tester sends by hand, the first one has a real client.
local function ask(topic: string, data: any): boolean
	serial += 1
	local before = #world.sent
	bus.OnServerEvent.fire(q, serial, topic, data)
	world.run(0.06)
	for i = before + 1, #world.sent do
		local m = world.sent[i]
		if m.player == q and m.args[1] == serial then
			return m.args[2] == true
		end
	end
	return false
end
local up = r.Vector3.new(0, 3.3, 0)
local function at(who: any): any
	return who.Character.PrimaryPart.Position
end
local function coins(who: any): number
	return who:GetAttribute("Coins") or 0
end
local seen: { [any]: { spotted: number, caught: number, lost: number, away: number } } = {}
for _, who in { p, q } do
	seen[who] = { spotted = 0, caught = 0, lost = 0, away = 0 }
end
hunter.Spotted:Connect(function(who)
	seen[who].spotted = world.now
end)
hunter.Caught:Connect(function(who, _, lost)
	seen[who].caught += 1
	seen[who].lost = lost
end)
hunter.Lost:Connect(function(who)
	seen[who].away += 1
end)
local first, last = cfg.mazes[1], cfg.mazes[#cfg.mazes]

-- Outside nobody is hunted, whatever is said about the place.
world.run(4)
assert(not p:GetAttribute("Hunted") and seen[p].caught == 0, "Players are hunted at the start")
for _, h in hunter:List() do
	assert(h.state == "rest", "A hunter roams although nobody is there")
end

-- Behind a shut gate nothing counts, from nowhere and for nobody.
if #cfg.mazes > 1 then
	assert(not q:GetAttribute("Open_" .. last.area), "The last maze is open from the start")
	for _, thing in hunter:Things() do
		if thing.area == last.area then
			world.move(q, thing.at + up)
			world.run(0.4)
			assert((q:GetAttribute("Carried") or 0) == 0, "A shut maze gives things away")
			break
		end
	end
end
if #cfg.gear > 0 then
	local item = cfg.gear[1]
	assert(ask("gear", { key = item.key }) == false or coins(q) > 0, "Gear is given away")
end
assert(not ask("gear", { key = "nothing" }), "Unknown gear can be bought")

-- A green pad is safe, as long as one likes.
world.move(q, hunter:Safe(first.area)[1] + up)
world.run(20)
assert(seen[q].caught == 0 and not q:GetAttribute("Hunted"), "Hunted on a safe pad")

-- Whoever stands still in a corridor is warned first and then caught. That costs
-- what one carries and nothing else.
local maze = rules.maze((function()
	for _, room in config.world.rooms do
		if room.id == first.area then
			return room.area.maze.rows
		end
	end
	return ""
end)())
local function inOpen(area: string)
	for _, h in hunter:List() do
		if h.area == area then
			for _, pad in hunter:Safe(area) do
				assert((h.at - pad).Magnitude > 6, "A hunter stands on a safe pad")
			end
		end
	end
end
assert(#rules.list(maze, "h") > 0, "Nobody lives in the first maze")
for _, thing in hunter:Things() do
	if thing.area == first.area then
		world.move(q, thing.at + up)
		break
	end
end
local begun = world.now
local had = coins(q)
local still = at(q)
while seen[q].caught == 0 and world.now - begun < 120 do
	world.run(0.1)
	inOpen(first.area)
	if seen[q].spotted > 0 and seen[q].caught > 0 then
		evidence.warned = math.floor((world.now - seen[q].spotted) * 10) / 10
	end
end
assert(seen[q].caught == 1, "Somebody who stands still is never caught, the hunt is no danger")
assert((evidence.warned or 0) >= cfg.warning * 0.9, "No warning before it catches somebody")
assert(seen[q].lost == 1 and (q:GetAttribute("Carried") or 0) == 0, "What one carries is not lost")
assert(coins(q) >= had, "Being caught costs money")
assert((at(q) - still).Magnitude > 4 and (at(q) - hunter:Safe(first.area)[1]).Magnitude < 8, "Caught players do not start at the door")
assert(q.Character:FindFirstChildOfClass("Humanoid").Health > 0, "Being caught kills")
evidence.secondsUntilCaught = math.floor(world.now - begun)

-- A sprint cannot be repeated at once, and the speed comes back as it was.
local human = q.Character:FindFirstChildOfClass("Humanoid")
local usual = human.WalkSpeed
assert(ask("sprint", {}), "Nobody can sprint")
assert(human.WalkSpeed > usual * 1.1, "A sprint is not faster")
assert(not ask("sprint", {}), "A sprint can be repeated at once")
world.run(cfg.sprint * 3)
assert(math.abs(human.WalkSpeed - usual) < 0.01, "The sprint never ends")
world.move(q, spawn.Position)

-- The whole way with somebody who runs.
local start = world.now
local flight = flights(world, p, r, 0.92, function()
	client.press("Sprint")
end)
flight.stay = false
local brought, best, opened = 0, 0, 1
local when: { number } = {}
hunter.Banked:Connect(function(who, n)
	if who == p then
		brought += n
		best = math.max(best, n)
		evidence.secondsToFirstRescue = evidence.secondsToFirstRescue or math.floor(world.now - start)
	end
end)
hunter.Opened:Connect(function(who)
	if who == p then
		opened += 1
		table.insert(when, math.floor(world.now - start))
	end
end)
local shop = nil :: any
for _, room in world.workspace:FindFirstChild("Map"):GetChildren() do
	if room:FindFirstChild("Opens") and #cfg.gear > 0 then
		for _, x in config.world.rooms do
			if x.id == room.Name and x.area.opens == "Gear" then
				shop = room:FindFirstChild("Opens")
			end
		end
	end
end
assert(#cfg.gear == 0 or shop, "Nowhere to get gear")
local bought = 0
local function walk(goal: any)
	local here = at(p)
	local to = flight.around(goal)
	local way = r.Vector3.new(to.X - here.X, 0, to.Z - here.Z)
	local far = math.min(way.Magnitude, 16 * 0.2)
	if far > 0.05 then
		world.move(p, r.CFrame.lookAt(here + way.Unit * far, here + way.Unit * (far + 4)))
	end
	world.run(0.2)
end
local function reach(d: any): boolean
	return rules.count(d, last.area) >= last.need
end
local save = world.system("core/save")
local progress = start
hunter.Banked:Connect(function(who)
	progress = if who == p then world.now else progress
end)
-- Four minutes without anything coming out will not become a game any more.
while world.now - start < 1100 and world.now - progress < 240 and not reach(save:Get(p)) do
	if flight.step() then
		continue
	end
	local goal = if hunter.cfg.share and p:GetAttribute("Led") ~= "hunter" then hunter:Safe(cfg.mazes[p:GetAttribute("Maze") or 1].area)[1] else p:GetAttribute("GoalAt")
	assert(goal, "No goal: " .. tostring(p:GetAttribute("Objective")))
	if shop and (shop.Position - at(p)).Magnitude < 5 then
		for _, prompt in world.prompts do
			if prompt.Parent == shop then
				world.use(p, shop)
				break
			end
		end
		world.run(0.6)
		local n = flight.buy(client)
		bought += n
		if n == 0 then
			-- Nothing one can afford after all: go on.
			for _ = 1, 10 do
				walk(hunter:Safe(cfg.mazes[p:GetAttribute("Maze") or 1].area)[1])
			end
		end
		continue
	end
	walk(goal)
end
evidence.broughtOut = brought
evidence.mostAtOnce = best
evidence.mazesOpened = opened
evidence.opened = when
evidence.escapes = seen[p].away
evidence.caught = seen[p].caught
evidence.gear = bought
evidence.minutes = math.floor((world.now - start) / 6) / 10
evidence.coins = coins(p)
assert(opened == #cfg.mazes, `Only {opened} of {#cfg.mazes} mazes after {evidence.minutes} minutes, caught {seen[p].caught} times, brought out {brought}`)
assert(reach(save:Get(p)), `The last maze is too hard: {brought} brought out, caught {seen[p].caught} times`)
assert(best > 1, "Nobody dares to take more than one")
assert(cfg.share or bought > 0 or #cfg.gear == 0, "Gear is never affordable")
assert(seen[p].spotted > 0, "The hunter never noticed anybody")
assert(evidence.secondsToFirstRescue <= 90, "The first thing comes out too late")
print("RISEBRICK_HUNT " .. serde.encode("json", evidence))
