--!strict
-- Is chased along the courses: a runner has to get away, a dawdler has to be
-- caught, checkpoints have to be safe and nobody may lose anything.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local Vector3 = r.Vector3
local evidence: { [string]: any } = {}
world.boot()
local map = world.workspace:FindFirstChild("Map")
local spawn = map:FindFirstChildWhichIsA("SpawnLocation", true) or world.workspace:FindFirstChild("SpawnLocation")
local p = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
world.run(1)
world.enter({ p })
world.run(1)
local giant, checks = world.system("npc/giant"), world.system("world/checkpoints")
local config = world.require(world.game:GetService("ReplicatedStorage").Trendforge.Config)
local cfg = giant.cfg
local root = p.Character.PrimaryPart
local human = p.Character:FindFirstChildOfClass("Humanoid")
local courses = {}
for _, route in config.world.site.routes do
	if route.kind == "course" and route.gates >= 2 then
		table.insert(courses, route)
	end
end
assert(#courses > 0, "Nothing to be chased along")
local woke, caught, escaped, closest = 0, 0, 0, math.huge
local wokeAt, caughtAt = 0, 0
giant.Woke:Connect(function()
	woke += 1
	wokeAt = world.now
end)
giant.Caught:Connect(function()
	caught += 1
	caughtAt = world.now
end)
giant.Escaped:Connect(function(_, _, near)
	escaped += 1
	closest = math.min(closest, near)
end)
local function tiles(id: string): { any }
	local model, list = map:FindFirstChild(id), {}
	while true do
		local name = `Step{#list}_`
		local tile = model:FindFirstChild(name .. "Top") or model:FindFirstChild(name .. "Mover")
		if not tile then
			return list
		end
		table.insert(list, tile)
	end
end
local function on(tile: any): any
	return tile.CFrame * Vector3.new(0, tile.Size.Y / 2, 0) + Vector3.new(0, 3, 0)
end
local highest, lowest = 0, math.huge
local function watch()
	local at = p:GetAttribute("GiantAt")
	if at then
		-- Neither in the air nor under the course.
		local c = giant:Chase(p)
		local i = giant.rules.leap(c.course.trail, c.s)
		local floor = c.course.trail.points[i][2]
		highest, lowest = math.max(highest, at.Y - floor), math.min(lowest, at.Y - floor)
	end
end
-- From tile to tile, with a moment to look before each jump.
local function hop(to: any, look: number): boolean
	local before = caught
	while (to - root.Position).Magnitude > 0.05 do
		local way = to - root.Position
		world.move(p, root.Position + way.Unit * math.min(way.Magnitude, human.WalkSpeed * 0.1))
		world.run(0.1)
		watch()
		if caught > before then
			return false
		end
	end
	world.run(look)
	return caught == before
end
local function start(list: { any })
	local way = (list[2].Position - list[1].Position) * Vector3.new(1, 0, 1)
	world.move(p, on(list[1]) - way.Unit * 9)
	world.run(0.4)
	world.move(p, on(list[1]))
	world.run(0.4)
end

-- Nobody is chased anywhere else.
world.run(3)
assert(not p:GetAttribute("GiantState"), "Chased without being on a course")

-- Whoever waits on a checkpoint stays safe. Whoever dawdles behind it is warned
-- and then caught, goes back to it and keeps everything.
local first = tiles(courses[1].id)
start(first)
world.run(8)
assert(woke == 0 and not p:GetAttribute("GiantAt"), "Chased on a checkpoint")
local coins, health = p:GetAttribute("Coins"), human.Health
assert(hop(on(first[2]), 0), "Caught right after leaving")
world.run(0.3)
assert(woke == 1 and p:GetAttribute("GiantState") ~= nil, "Nothing comes after somebody on the course")
local begun = world.now
while caught == 0 and world.now - begun < 40 do
	world.run(0.1)
	watch()
end
assert(caught == 1, "It never reaches somebody who stands still")
evidence.chaseWarned = math.floor((caughtAt - wokeAt) * 10) / 10
assert(caughtAt - wokeAt >= cfg.warning, "Caught without a warning")
assert((root.Position - on(first[1])).Magnitude < 6, "Caught players are not back on the checkpoint")
assert((p:GetAttribute("Coins") or 0) >= (coins or 0) and human.Health >= health, "Being caught costs something")
world.run(2)
assert(not p:GetAttribute("GiantAt"), "It waits on the checkpoint")
-- Whoever thinks better of it at once is safe again.
hop(on(first[2]), 0)
hop(on(first[1]), 0.5)
assert(caught == 1 and not p:GetAttribute("GiantState"), "Going back to the checkpoint is not safe")
-- After a fall it starts over with its warning.
hop(on(first[2]), 1)
assert(p:GetAttribute("GiantState") ~= nil, "Nothing comes the second time")
world.move(p, root.Position - Vector3.new(0, 60, 0))
world.run(0.4)
assert(p:GetAttribute("GiantState") == nil, "A fall does not start the chase over")

-- Every course that a new player can walk, with a moment on every tile.
local slowest = 0
evidence.chaseCourses = 0
for i, route in courses do
	if route.speed and route.speed > human.WalkSpeed then
		human.WalkSpeed = route.speed
	end
	local list = tiles(route.id)
	start(list)
	-- On speed stages the tiles are small and one runs through.
	local look = if route.speed then 0.05 else 0.3
	local tries = caught
	local n = 2
	while n <= #list do
		if hop(on(list[n]), look) then
			n += 1
		else
			assert(caught - tries < 3, `Nobody gets away on {route.id}`)
			start(list)
			n = 2
		end
	end
	assert(not checks:Progress(p, route.id).started, `{route.id} cannot be finished`)
	assert(not p:GetAttribute("GiantState"), "It goes on behind the finish")
	slowest = math.max(slowest, caught - tries)
	evidence.chaseCourses = i
	world.run(0.5)
end
local form = p:GetAttribute("GiantForm")
assert(form == giant.rules.form(cfg.cast, #courses), "The next one does not take over")
assert(#courses < (cfg.cast[2] and cfg.cast[2].finishes or 1e9) or form > 1, "Always the same one")
evidence.chaseForm = form
assert(#world.errors == 0, tostring(world.errors[1]))
assert(lowest > -3, "It runs under the course")
assert(highest < 16, "It flies above the course")
evidence.chaseEscapes = escaped
evidence.chaseCaught = caught
evidence.chaseClosest = math.floor(closest)
print("RISEBRICK_GIANT " .. serde.encode("json", evidence))
