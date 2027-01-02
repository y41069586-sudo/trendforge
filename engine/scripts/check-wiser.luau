--!strict
-- The hunter learns: whoever hides twice in the same place is found there the second
-- time, whoever takes another one is not. Args: place.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local world = emulator.open(process.args[1])
local r = emulator.roblox
world.boot()
local beast = world.system("npc/stalker")
local house = world.system("world/building")
local hiding = world.system("world/hiding")
assert(beast and hiding and house, "nobody hunts here")
beast.cfg.learn = { { after = 1, what = "remember", text = "It knows this place" } }
local p = world.join(world.workspace:FindFirstChildWhichIsA("SpawnLocation", true).CFrame + r.Vector3.new(0, 3, 0))
world.enter({ p })
world.run(1)
local first, second = nil :: any, nil :: any
for _, a in house:Hides() do
	for _, b in house:Hides() do
		if a ~= b and not first and (a.front - b.front).Magnitude < 60 and house:Way(a.front, b.front) then
			first, second = a, b
		end
	end
end
if not first then
	-- With a single place it never holds it against anybody.
	print("RISEBRICK_WISER " .. serde.encode("json", { places = 0 }))
	return
end
local breathe = require("./breath")(world, hiding)
local dragged, learned = 0, 0
beast.Dragged:Connect(function()
	dragged += 1
end)
beast.Learned:Connect(function()
	learned += 1
end)
beast:Prey({ p })
local function hide(h: any)
	if hiding:Hidden(p) then
		hiding:Expose(p)
	end
	world.move(p, h.front)
	local best, least = nil :: any, 9
	for _, prompt in world.prompts do
		if prompt.ActionText == "Hide / Exit" and prompt.Parent and (prompt.Parent.Position - h.front).Magnitude < least then
			best, least = prompt, (prompt.Parent.Position - h.front).Magnitude
		end
	end
	assert(best and world.use(p, best.Parent), "nobody can hide there")
	assert(hiding:Hidden(p), "not hidden")
end
-- It is called to the place and searches until it gives up.
local function visit(h: any): number
	local before = dragged
	-- From the other place: the way from there is known to be free.
	beast:Put(second.front, "roam")
	beast:Noise(h.front, 500)
	for k = 1, 300 do
		world.run(0.1)
		breathe(p)
		if k % 5 > 0 then
			continue
		end
		if dragged > before or beast:State() == "roam" then
			break
		end
	end
	beast:Away()
	return dragged - before
end
hide(first)
assert(visit(first) == 0, "found the first time already")
assert(learned == 1, "it learned nothing from coming in vain")
hide(second)
assert(visit(first) == 0, "found although they took another place")
hide(first)
visit(first)
hide(first)
assert(visit(first) == 1, "not found in the place it knows")
assert(#world.errors == 0, tostring(world.errors[1]))
print("RISEBRICK_WISER " .. serde.encode("json", { places = 2, learned = learned, found = dragged }))
