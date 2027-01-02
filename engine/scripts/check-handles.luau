--!strict
-- Uses everything world/handles answers for and says what happened. Args: place.
local process = require("@lune/process")
local emulator = require("./emulator")
local world = emulator.open(process.args[1])
local r = emulator.roblox
world.boot()
local p = world.join(world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0))
world.run(1)
local config = world.require(world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge"):FindFirstChild("Config"))
local folder = world.workspace:FindFirstChild("Handles")
assert(folder, "Nothing answers")
local notify = world.system("ui/notify")
local said: { string } = {}
local send = notify.Send
notify.Send = function(self: any, who: any, text: string, style: string)
	table.insert(said, text)
	return send(self, who, text, style)
end
for _, entry in config.systems["world/handles"].things do
	local mark = folder:FindFirstChild("Handle_" .. entry.model)
	assert(mark, entry.model .. " stands nowhere")
	table.clear(said)
	local lamps: { any } = {}
	for _, part in world.workspace:FindFirstChild("Map"):GetDescendants() do
		if part:IsA("BasePart") and part.Material == r.Enum.Material.Neon and (part.Position - mark.Position).Magnitude < 5 then
			table.insert(lamps, part)
		end
	end
	local seen = {}
	for _ = 1, 2 do
		world.move(p, mark.Position + r.Vector3.new(0, 0, 3))
		world.run(0.8)
		assert(world.use(p, mark), entry.model .. " has a button nobody can press")
		world.run(0.2)
		if entry.act == "switch" then
			table.insert(seen, if lamps[1].Material == r.Enum.Material.Neon then "on" else "off")
		end
	end
	if entry.act == "sit" then
		local h = p.Character:FindFirstChildOfClass("Humanoid")
		table.insert(seen, if h.SeatPart == mark then "sits" else "stands")
	end
	print(`{entry.model}: {entry.act} {table.concat(seen, ", ")} {table.concat(said, " | ")}`)
end
assert(#world.errors == 0, tostring(world.errors[1]))
