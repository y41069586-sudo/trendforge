--!strict
-- Plays every declared rule of an exported game with simulated players. The
-- conditions are evaluated here a second time, apart from the game's own code.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local r = emulator.roblox
local Vector3 = r.Vector3
local world = emulator.open(process.args[1])
local trendforge = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(trendforge:FindFirstChild("Config"))
local rules = config.systems["core/rules"].rules
local map = world.workspace:FindFirstChild("Map")
local spawn = world.workspace:FindFirstChild("SpawnLocation").Position + Vector3.new(0, 3, 0)

local function thing(name: string): any
	local room, part = name:match("^([^/]+)/(.+)$")
	return if room then map:FindFirstChild(room):FindFirstChild(part) else map:FindFirstChild("T_" .. name, true)
end
world.boot()
assert(#world.warnings == 0, tostring(world.warnings[1]))
local system = world.system("core/rules")
local players: { any } = {}
local fired: { [string]: number } = {}
local first: { [string]: number } = {}
local wrong: { string } = {}
local byId: { [string]: any } = {}
local need = 2
for _, rule in rules do
	byId[rule.id] = rule
	need = math.max(need, rule.count)
end
local function read(c: any, p: any): number
	return (if c.of == "world" then trendforge else p):GetAttribute(c.what) or 0
end
local before: { [string]: any } = {}
local function snapshot(p: any): any
	local h = p.Character:FindFirstChildOfClass("Humanoid")
	return { health = h.Health, position = p.Character.PrimaryPart.Position }
end
local function complain(text: string)
	if #wrong < 6 then
		table.insert(wrong, text)
	end
end
system.Fired:Connect(function(id, who)
	fired[id] = (fired[id] or 0) + 1
	for _, p in who do
		for _, c in byId[id].when do
			local v = read(c, p)
			if not (if c.op == "min" then v >= c.value elseif c.op == "max" then v <= c.value else v == c.value) then
				complain(`Rule {id} fired although {c.what} was {v}`)
			end
		end
	end
	if fired[id] > 1 then
		return
	end
	first[id] = math.floor(world.now)
	local p = who[1]
	local state = snapshot(p)
	local values = {}
	for i, e in byId[id].effects do
		if e.act == "add" or e.act == "set" then
			values[i] = read(e, p)
		elseif e.act == "raise" then
			values[i] = thing(e.thing).Position.Y
		end
	end
	before[id] = { p = p, state = state, values = values, at = world.now }
end)
-- Every kind of effect must really show in the world right after a rule fired.
local function verify(id: string)
	local b = before[id]
	before[id] = nil
	local rule = byId[id]
	if not b or world.now - b.at > 0.6 then
		return
	end
	local count: { [string]: number } = {}
	for _, e in rule.effects do
		count[e.act .. e.thing .. e.what] = (count[e.act .. e.thing .. e.what] or 0) + 1
	end
	for i, e in rule.effects do
		if count[e.act .. e.thing .. e.what] > 1 then
			continue
		end
		local h = b.p.Character:FindFirstChildOfClass("Humanoid")
		local missing = false
		if e.act == "open" or e.act == "close" then
			missing = thing(e.thing).CanCollide == (e.act == "open")
		elseif e.act == "add" and e.of == "world" then
			missing = e.value ~= 0 and #rules == 1 and read(e, b.p) == b.values[i]
		elseif e.act == "add" then
			missing = e.value > 0 and read(e, b.p) == b.values[i]
		elseif e.act == "speed" then
			missing = math.abs(h.WalkSpeed - e.value) > 0.01
		elseif e.act == "hurt" then
			missing = e.value > 0 and h.Health >= b.state.health
		elseif e.act == "launch" then
			missing = b.p.Character.PrimaryPart.AssemblyLinearVelocity.Y ~= e.value
		elseif e.act == "send" then
			missing = (b.p.Character.PrimaryPart.Position - thing(e.thing).Position).Magnitude > 9
		end
		if e.act == "raise" then
			missing = math.abs(e.value) > 1 and thing(e.thing).Position.Y == b.values[i] and world.now - b.at > 0.45
		end
		if missing then
			complain(`Rule {id} fires, but its effect {e.act} {e.thing}{e.what} does not happen`)
		end
	end
end
local function settle(seconds: number)
	local left = seconds
	while left > 0 do
		world.run(math.min(0.25, left))
		left -= 0.25
		for id in before do
			verify(id)
		end
	end
end
local function rest()
	for i, p in players do
		world.move(p, spawn + Vector3.new(i * 3, 0, 0))
		p.Character:FindFirstChildOfClass("Humanoid").Health = 100
	end
	settle(0.5)
end
local function onto(part: any, count: number)
	for i = 1, count do
		world.move(players[i], part.CFrame * Vector3.new((i % 3 - 1) * 1.5, part.Size.Y / 2 + 3, 0))
	end
end
table.insert(players, world.join(r.CFrame.new(spawn)))
for i = 2, need do
	table.insert(players, world.join(r.CFrame.new(spawn + Vector3.new(i * 3, 0, 0))))
end
settle(0.5)

local tooFew = 0
local pass = 0
local function complete(): boolean
	for id in byId do
		if not fired[id] then
			return false
		end
	end
	return true
end
while pass < 120 and not complete() do
	pass += 1
	for _, rule in rules do
		if rule.on == "use" then
			local part = thing(rule.thing)
			world.move(players[1 + pass % #players], part.Position + Vector3.new(3, 1, 0))
			settle(0.2)
			world.use(players[1 + pass % #players], part)
			settle(0.3)
		elseif rule.on == "stand" or rule.on == "leave" then
			local part = thing(rule.thing)
			local count = if rule.count == 0 then #players else rule.count
			rest()
			if count > 1 and rule.on == "stand" and pass == 1 then
				local prior = fired[rule.id]
				onto(part, count - 1)
				settle(rule.seconds + 0.6)
				if fired[rule.id] ~= prior then
					complain(`Rule {rule.id} fires with {count - 1} instead of {count} players`)
				end
				tooFew += 1
			end
			onto(part, count)
			settle(rule.seconds + 0.6)
			if rule.on == "leave" then
				rest()
			end
		elseif rule.on == "every" and pass == 1 then
			settle(rule.seconds + 0.6)
		end
	end
	rest()
	settle(1)
end
for _, rule in rules do
	if not fired[rule.id] then
		local why = {}
		for _, c in rule.when do
			table.insert(why, `{c.what} {c.op} {c.value} (now {read(c, players[1])})`)
		end
		complain(`Rule {rule.id} never fires while playing. Conditions: {if #why > 0 then table.concat(why, ", ") else "none"}`)
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
assert(#world.warnings == 0, tostring(world.warnings[1]))
assert(#wrong == 0, table.concat(wrong, "\n"))
local slowest = 0
for _, at in first do
	slowest = math.max(slowest, at)
end
print("RISEBRICK_RULES " .. serde.encode("json", {
	rulesFired = #rules,
	rulePlayers = #players,
	rulesTooFewChecked = tooFew,
	secondsToAllRules = slowest,
}))
