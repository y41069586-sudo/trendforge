--!strict
-- Walks through a game as if its sounds were uploaded and writes down what a player
-- hears: the ground, steps on every floor, doors, the moments with a sound of their
-- own, danger far and near, and the silence before it. Args: place.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
world.boot()
local V = r.Vector3
local p = world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + V.new(0, 3, 0))
local client = clients.attach(world, p)
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local cfg = world.require(shared:FindFirstChild("Config")).systems["audio/scape"]
local book = client.system("core/baked").book
local scape = client.system("audio/scape")
local net = world.system("core/net")
-- Every sound of the list gets a number of its own.
local names: { [string]: string } = {}
local count = 0
local function known(key: string)
	if key ~= "" and not book.sound[key] then
		count += 1
		book.sound[key] = tostring(9000 + count)
		names["rbxassetid://" .. (9000 + count)] = key
	end
end
for _, list in { cfg.grounds, cfg.steps, cfg.doors, cfg.things, cfg.cues, cfg.signals } do
	for _, row in list do
		known(row.key)
	end
end
known(cfg.far)
known(cfg.near)
local from = #client.sounds
local function heard(key: string): boolean
	for i = from + 1, #client.sounds do
		if names[client.sounds[i].id] == key then
			return true
		end
	end
	return false
end
local function next_()
	from = #client.sounds
end
local evidence = { scapeSounds = count, scapeSteps = 0, scapeCues = 0, scapeDoors = 0, scapeSignals = #cfg.signals, scapeThings = 0 }

world.run(1.5)
if #cfg.grounds > 0 then
	local rules = world.require(shared:FindFirstChild("Systems"):FindFirstChild("audio"):FindFirstChild("scape"))
	local row = rules.ground(cfg.grounds, p:GetAttribute("Place") or "")
	assert(not row or heard(row.key), "Where the game begins one hears no ground")
end
local human = p.Character:FindFirstChildOfClass("Humanoid")
for _, row in cfg.steps do
	human.FloorMaterial = r.Enum.Material[row.materials[1] or "Foil"]
	next_()
	for _ = 1, 12 do
		world.move(p, p.Character.PrimaryPart.Position + V.new(1.6, 0, 0))
		world.run(0.1)
	end
	assert(heard(row.key), `Nobody hears the steps {row.key}`)
	evidence.scapeSteps += 1
	for _ = 1, 12 do
		world.move(p, p.Character.PrimaryPart.Position - V.new(1.6, 0, 0))
		world.run(0.1)
	end
end
human.FloorMaterial = r.Enum.Material.Plastic
local feel = world.require(shared:FindFirstChild("Systems"):FindFirstChild("fx"):FindFirstChild("feel"))
for _, row in cfg.cues do
	next_()
	local now = world.now
	client.system("fx/feel"):Cue(row.cue, p.Character.PrimaryPart.Position)
	world.run(0.1)
	assert(heard(row.key), `The moment {row.cue} does not play {row.key}`)
	for i = from + 1, #client.sounds do
		local one = client.sounds[i]
		local first = feel.cues[row.cue].notes[1]
		-- Other things may hum at this very moment, so the pitch has to match as well.
		local same = first ~= nil and one.id == feel.tone and one.at - now < 0.001 and math.abs(one.speed - feel.speed(first[1])) < 0.001
		assert(not same, `The moment {row.cue} still plays the notes of every game`)
	end
	evidence.scapeCues += 1
end
for _, row in cfg.doors do
	next_()
	net:Send("all", "scape", { key = row.key, loud = row.loud, at = p.Character.PrimaryPart.Position })
	world.run(0.2)
	assert(heard(row.key), `Nobody hears the door {row.key}`)
	evidence.scapeDoors += 1
end
for _, part in world.workspace:GetChildren() do
	if part.Name:sub(1, 4) == "Hum_" then
		evidence.scapeThings += 1
	end
end
assert(evidence.scapeThings == #cfg.things, "A thing that should sound is not there")
if cfg.near ~= "" then
	local at = p.Character.PrimaryPart.Position
	local dread = client.system("fx/dread")
	local function danger(amount: number, hunted: boolean, seconds: number)
		for _ = 1, math.ceil(seconds / 0.1) do
			if dread then
				dread:Near(at + V.new(0, 0, 40), amount, hunted)
			else
				scape:Danger(at + V.new(0, 0, 40), amount, hunted)
			end
			world.run(0.1)
		end
	end
	next_()
	danger(0.2, false, 1.5)
	-- Whoever hunts here may have been heard from the first second on.
	local here = from
	from = 0
	assert(cfg.far == "" or heard(cfg.far), "Nobody hears danger that is still far away")
	from = here
	assert(not heard(cfg.near), "Danger far away sounds like danger close by")
	danger(0.9, true, 0.8)
	assert(heard(cfg.near), "Danger close by sounds like nothing")
	if cfg.hush > 0 then
		for _, sound in world.game:GetService("SoundService"):GetChildren() do
			if sound:IsA("Sound") and sound.Looped and names[sound.SoundId] and #cfg.grounds > 0 then
				assert(sound.Volume < 0.12, `When danger notices somebody {names[sound.SoundId]} goes on as if nothing had happened`)
			end
		end
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
print("RISEBRICK_SCAPE " .. serde.encode("json", evidence))
