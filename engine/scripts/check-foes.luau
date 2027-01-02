--!strict
-- Plays the whole fight: from the wooden weapon through every area to the boss
-- and on. One tester steps aside, one never does, a third tries to cheat.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local duels = require("./duel")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local evidence: { [string]: any } = {}
world.boot()
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(shared:FindFirstChild("Config"))
local cfg = config.systems["npc/foes"]
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local p, q = world.join(spawn), world.join(spawn)
local client = clients.attach(world, p)
world.run(1)
world.enter({ p, q })
world.run(1)
client.click("PLAY")
client.settle()
local foes, save = world.system("npc/foes"), world.system("core/save")
local bus = shared:FindFirstChild("RisebrickBus")
local serial = 0
local net = client.system("core/net")
local function ask(who: any, topic: string, data: any): boolean
	-- The first tester has a real client, whose numbers must not be mixed up.
	if who == p then
		local answer = nil :: boolean?
		net:Ask(topic, data, function(ok)
			answer = ok == true
		end)
		world.run(0.06)
		return answer == true
	end
	serial += 1
	local before = #world.sent
	bus.OnServerEvent.fire(who, serial, topic, data)
	world.run(0.06)
	for i = before + 1, #world.sent do
		local m = world.sent[i]
		if m.player == who and m.args[1] == serial then
			return m.args[2] == true
		end
	end
	return false
end
local function coins(who: any): number
	return who:GetAttribute("Coins") or 0
end
local map = world.workspace:FindFirstChild("Map")
local function centre(area: string): any
	return map:FindFirstChild(area):FindFirstChild("Floor").Position + r.Vector3.new(0, 3.5, 0)
end
local function list(area: string): { any }
	local out = {}
	for _, f in foes:List() do
		if f.area == area then
			table.insert(out, f)
		end
	end
	return out
end

-- Everybody is where it belongs and nobody attacks who stays outside.
assert(#cfg.kinds > 0 and cfg.kinds[#cfg.kinds].boss, "There is no boss at the end")
for _, kind in cfg.kinds do
	assert(#list(kind.area) >= kind.count, "Missing on its field: " .. kind.name)
	local at, floor = centre(kind.area), map:FindFirstChild(kind.area):FindFirstChild("Floor")
	for _, f in list(kind.area) do
		local d = f.at - at
		assert(math.abs(d.X) < floor.Size.X / 2 and math.abs(d.Z) < floor.Size.Z / 2, "Stands outside of its field: " .. kind.name)
	end
end
world.run(4)
local human = p.Character:FindFirstChildOfClass("Humanoid")
assert(human.Health == human.MaxHealth, "Players are attacked at the start")

-- What is not open yet cannot be fought, from nowhere and by nobody.
local last = cfg.kinds[#cfg.kinds]
if #cfg.kinds > 1 then
	assert(not p:GetAttribute("Open_" .. last.area), "The boss is open from the start")
	world.move(q, list(last.area)[1].at + r.Vector3.new(0, 3, 6))
	world.run(0.3)
	for _ = 1, 6 do
		ask(q, "strike", { special = false })
		world.run(0.5)
	end
	local boss = list(last.area)[1]
	assert(boss.health == boss.max, "The boss can be hurt before it is open")
	assert(coins(q) == 0 or (save:Get(q).foes or {})[last.name] == nil, "A closed boss pays")
end
if #cfg.weapons > 1 then
	-- A walk through the world may have paid already.
	local had = coins(q)
	local got = ask(q, "arm", {})
	assert(got == (had >= cfg.weapons[2].price), "A weapon is given away or refused to somebody with enough")
end
if #cfg.classes > 1 and cfg.classes[2].from > 1 then
	assert(not ask(q, "class", { index = 2 }), "A class opens too early")
end
assert(not ask(q, "class", { index = 1 }), "The same class can be chosen twice")
-- Striking faster than the weapon allows changes nothing.
world.move(q, centre(cfg.kinds[1].area))
world.run(1)
local quick = 0
for _ = 1, 12 do
	quick += if ask(q, "strike", { special = false }) then 1 else 0
end
assert(quick <= 3, `Somebody strikes {quick} times within a second`)
world.move(q, spawn)

-- The way through, with nothing given: first area, better weapon, next area.
local duel = duels(world, p, r, 0.85, function(special)
	client.press(if special then "Special" else "Strike")
	client.press(if special then "Special" else "Strike", true)
end)
local fell, hits, beaten, defeated = 0, 0, 0, 0
local firstAt: number? = nil
local begin = world.now
foes.Fell:Connect(function(who)
	fell += if who == p then 1 else 0
end)
foes.Hit:Connect(function(who)
	hits += if who == p then 1 else 0
end)
foes.Defeated:Connect(function(who)
	if who == p then
		defeated += 1
		firstAt = firstAt or world.now - begin
	end
end)
foes.Beaten:Connect(function(who)
	beaten += if who == p then 1 else 0
end)
-- A boss announces itself once, and nobody is hurt while its scene plays.
local met, shown = 0, {} :: { [string]: number }
foes.Met:Connect(function(who)
	met += if who == p then 1 else 0
end)
local scenes = world.system("fx/scenes")
if scenes then
	scenes.Played:Connect(function(who, name)
		if who == p then
			shown[name] = (shown[name] or 0) + 1
		end
	end)
end
local opened: { number } = {}
local gap, news = 0, world.now
local function fresh()
	gap = math.max(gap, world.now - news)
	news = world.now
end
foes.Armed:Connect(fresh)
foes.Opened:Connect(function(who)
	if who == p then
		table.insert(opened, math.round(world.now - begin))
		fresh()
	end
end)
local function buy()
	local offer = foes:Next(p)
	if offer and coins(p) >= offer.price then
		local had = coins(p)
		assert(ask(p, "arm", {}), "An affordable weapon is refused")
		assert(coins(p) <= had - offer.price + 1000, "The weapon costs nothing")
		world.run(0.6)
		local held = p.Character:FindFirstChild("Weapon")
		assert(held, "The weapon is not in the hand")
	end
end
local longest = 1500
while beaten < 1 and world.now - begin < longest do
	buy()
	if not duel.step() then
		local goal = duel.goal()
		assert(goal, "The way is not shown during the fight")
		local here = p.Character.PrimaryPart.Position
		local way = goal - here
		world.move(p, if way.Magnitude > 3 then here + way.Unit * math.min(way.Magnitude - 1, 3.2) else here)
		world.run(0.25)
	end
end
fresh()
assert(beaten >= 1, `The boss does not fall within {longest / 60} minutes, stage {p:GetAttribute("Rung")}, weapon {p:GetAttribute("Arm")}, fell {fell} times`)
evidence.minutesToBoss = math.round((world.now - begin) / 6) / 10
evidence.secondsToFirstDefeat = math.round(firstAt or -1)
evidence.longestWithoutNews = math.round(gap)
evidence.foesDefeated = defeated
evidence.bossesBeaten = beaten
evidence.fell = fell
evidence.hits = hits
evidence.dodged = duel.dodged
evidence.weapon = p:GetAttribute("Arm")
for i, at in opened do
	evidence["area" .. (i + 1) .. "Seconds"] = at
end
assert(met >= 1 and met <= 1 + (world.now - begin) / 240, `The boss announces itself {met} times`)
for _, scene in if scenes then scenes.cfg.scenes else {} do
	if scene.only == "" and (scene.on == "boss" or scene.on == "beaten") then
		assert(shown[scene.name], "Never shown in the fight: " .. scene.name)
	end
end
assert(hits > 0, "Enemies never hit anybody")
assert(duel.dodged > 0, "There was nothing to avoid")

-- The boss comes back stronger.
local boss = list(last.area)[1]
assert(boss.state == "down", "A beaten boss still stands")
world.run(cfg.bossBack + 1)
local again = list(last.area)[1]
assert(again.state ~= "down" and again.stars == 1 and again.max > boss.max, "The boss does not come back stronger")

duel.stay = true
-- Every class can be chosen now and brings its own weapon.
for i, class in cfg.classes do
	if i > 1 then
		assert(ask(p, "class", { index = i }), "Cannot be chosen after the boss: " .. class.name)
		world.run(0.6)
		assert(p.Character:FindFirstChild("Weapon"):GetAttribute("Name") == class.model .. p:GetAttribute("Arm"), "The wrong weapon: " .. class.name)
		assert(p:GetAttribute("Style") == class.style, "The wrong way to fight: " .. class.name)
		-- It must be good for something.
		world.move(p, centre(cfg.kinds[1].area))
		local before = defeated
		for _ = 1, 260 do
			if defeated > before then
				break
			end
			if not duel.step() then
				world.run(0.25)
			end
		end
		assert(defeated > before, "Cannot win a single fight: " .. class.name)
	end
end
evidence.classes = #cfg.classes

-- Who stands still gets hurt, stands in front again and loses nothing.
local before = coins(q)
local down = 0
foes.Fell:Connect(function(who)
	down += if who == q then 1 else 0
end)
world.move(p, spawn)
world.move(q, centre(cfg.kinds[1].area))
for _ = 1, 400 do
	if down > 0 then
		break
	end
	world.run(0.25)
end
assert(down > 0, "Whoever stands still among enemies is never beaten")
local body = q.Character:FindFirstChildOfClass("Humanoid")
assert(body.Health > 0 and coins(q) >= before, "Being beaten costs something")
assert(not duel.field(q.Character.PrimaryPart.Position), "Whoever is beaten still stands among the enemies")

-- Both helped, both are paid.
world.move(q, spawn)
world.run(6)
local prey = nil :: any
for _, f in list(cfg.kinds[1].area) do
	prey = if f.state ~= "down" then f else prey
end
assert(prey, "Nobody came back")
local mine, theirs = 0, 0
foes.Defeated:Connect(function(who)
	mine += if who == p then 1 else 0
	theirs += if who == q then 1 else 0
end)
foes:Choose(p, 1)
local function face(who: any, side: number)
	local at = nil :: any
	for _, f in foes:List() do
		at = if f.index == prey.index then f.at else at
	end
	world.move(who, r.CFrame.lookAt(at + r.Vector3.new(side, 3, 0), at + r.Vector3.new(0, 3, 0)))
end
face(q, -3)
ask(q, "strike", { special = false })
for _ = 1, 30 do
	if mine > 0 then
		break
	end
	face(p, 3)
	ask(p, "strike", { special = false })
	world.run(0.5)
end
assert(mine > 0, "The second fight cannot be won")
evidence.paidTogether = theirs

assert(#world.errors == 0, tostring(world.errors[1]))
assert(#world.warnings == 0, tostring(world.warnings[1]))
print("RISEBRICK_FOES " .. serde.encode("json", evidence))
