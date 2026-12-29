--!strict
-- The lobby as somebody meets it who comes alone: the goal leads to the start, the
-- light stands there, nobody waits for people who are not there, and whoever wants
-- company gets the time for it. Args: place.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
world.boot()
local V = r.Vector3
local lobby = world.system("core/departures")
assert(lobby, "no lobby")
local cfg = lobby.cfg
local start = world.workspace:FindFirstChildWhichIsA("SpawnLocation", true).CFrame + V.new(0, 3, 0)
local place = world.workspace:FindFirstChild("Map"):FindFirstChild("Spot_" .. cfg.places[1].spot, true)
local gone = 0
lobby.Left:Connect(function()
	gone = world.now
end)
local p = world.join(start)
local client = clients.attach(world, p)
world.run(4)
client.click("PLAY")
world.run(2)
local led = p:GetAttribute("GoalAt")
assert(led and (led - place.Position).Magnitude < 1, "the goal does not lead to the start")
assert(place:FindFirstChild("DepartureLight", true), "no light over the start")
local function step(inside: boolean)
	world.move(p, if inside then place.CFrame else start)
	world.run(0.6)
end
-- Company: whoever leads asks for it, then steps out again.
step(true)
assert(p:GetAttribute("Boarding") == 1, "nobody got in")
assert(p:GetAttribute("Objective") == cfg.waitText, "whoever stands there is not told to stay")
assert((p:GetAttribute("GoalAt") - place.Position).Magnitude < 1, "the goal leads away from the place one waits at")
-- One paper at a time: the card of the group hides the line with the goal.
for _, g in p:FindFirstChildOfClass("PlayerGui"):GetDescendants() do
	if g.Name == "Goal" and g.ClassName == "Frame" then
		assert(not g.Visible, "the goal lies under the card of the group")
	end
end
assert(client.click("Invite friends"), "no button to invite anybody")
world.run(8)
assert(gone == 0, "it left although somebody was asked to come along")
step(false)
world.run(1)
assert(p:GetAttribute("Objective") ~= nil, "whoever stepped out has no goal any more")
-- Alone: it goes at once.
local since = world.now
step(true)
world.run(7)
assert(gone > 0, "whoever is alone still waits")
assert(p:GetAttribute("Objective") ~= cfg.waitText, "whoever left is still told to wait")
assert(#world.errors == 0, tostring(world.errors[1]))
print("RISEBRICK_LOBBY " .. serde.encode("json", { alone = math.round((gone - since) * 10) / 10, seconds = cfg.seconds }))
