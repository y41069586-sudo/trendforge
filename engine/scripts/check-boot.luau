--!strict
-- Starts any exported game with all of its server code, lets two players join,
-- walks one of them through every place and lets both leave.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local world = emulator.open(process.args[1])
local spawn = world.workspace:FindFirstChild("SpawnLocation")
local function settled(when: string)
	assert(#world.errors == 0, when .. ": " .. tostring(world.errors[1]))
	for _, line in world.warnings do
		-- Boot reports a system that failed to start as a warning.
		-- Services that are missing offline may say so, everything else is a bug.
		local offline = line:find("lookup unavailable", 1, true) or line:find("release unconfirmed", 1, true)
		assert(offline, when .. ": " .. line)
	end
end
world.boot()
settled("start")
local first = world.join(spawn.CFrame + emulator.roblox.Vector3.new(0, 3, 0))
world.run(3)
local second = world.join(spawn.CFrame + emulator.roblox.Vector3.new(3, 3, 0))
settled("join")
world.enter({ first, second })
settled("ready")
local places = 0
local map = world.workspace:FindFirstChild("Map")
for _, room in if map then map:GetChildren() else {} do
	local point = room:FindFirstChild("Waypoint")
	if point then
		world.move(first, point.CFrame)
		world.run(1.2)
		places += 1
	end
end
settled("walk")
world.leave(first)
world.run(4)
world.leave(second)
world.run(4)
settled("leave")
print("RISEBRICK_BOOT " .. serde.encode("json", { bootPlaces = places, bootSeconds = math.floor(world.now) }))
