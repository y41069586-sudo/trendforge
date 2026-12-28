--!strict
-- Plays an exported open world with its own server code: every route in order,
-- falls, goods, purchases, plots and leaving players.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local rounds = require("./check-rounds")
local launches = require("./check-launch")
local strides = require("./check-stride")
local r = emulator.roblox
local Vector3, CFrame = r.Vector3, r.CFrame

local world = emulator.open(process.args[1])
local evidence: { [string]: any } = {}
world.boot()
local map = world.workspace:FindFirstChild("Map")
local config = world.require(world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge"):FindFirstChild("Config"))
local site = config.world.site
local spawn = world.workspace:FindFirstChild("SpawnLocation")
local p = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
world.enter({ p })
assert(#world.warnings == 0, "Boot: " .. tostring(world.warnings[1]))

local runs = config.systems["world/checkpoints"]
if runs then
	local system = world.system("world/checkpoints")
	local finished: { [string]: number } = {}
	local rescued = 0
	system.Finished:Connect(function(who, id, seconds)
		if who ~= p then
			return
		end
		assert(seconds > 0, "wrong finisher")
		finished[id] = (finished[id] or 0) + 1
	end)
	system.Rescued:Connect(function()
		rescued += 1
	end)
	local function pass(gate: any)
		for _, z in { -8, 0, 8 } do
			world.move(p, gate.CFrame * CFrame.new(0, 0, z))
			world.run(0.12)
		end
	end
	local gates = 0
	for _, route in site.routes do
		if route.gates < 2 then
			continue
		end
		local model = map:FindFirstChild(route.id)
		-- Skipping ahead must never count.
		pass(model:FindFirstChild("Gate" .. route.gates))
		assert(not finished[route.id], "Route " .. route.id .. " ends without a start")
		local laps = if route.closed then runs.laps else 1
		pass(model:FindFirstChild("Gate1"))
		for _ = 1, laps do
			for i = 2, route.gates do
				if route.kind == "course" and i >= 3 then
					local last = model:FindFirstChild("Gate" .. i - 1)
					world.move(p, last.Position - Vector3.new(0, 60, 0))
					world.run(0.15)
					local distance = (p.Character.PrimaryPart.Position - last.Position).Magnitude
					assert(distance < 6, "Fall did not return to the last checkpoint on " .. route.id)
					world.run(1)
				end
				pass(model:FindFirstChild("Gate" .. i))
				gates += 1
			end
			if route.closed then
				assert(not finished[route.id], "Route " .. route.id .. " ends early")
				pass(model:FindFirstChild("Gate1"))
			end
			world.run(1)
		end
		if route.closed then
			evidence.lapsCompleted = math.max(evidence.lapsCompleted or 0, laps)
		end
		assert(finished[route.id] == 1, "Route " .. route.id .. " cannot be finished")
		world.run(runs.cooldown + 1)
	end
	local movers = 0
	for _, part in map:GetDescendants() do
		if part.Name:match("_Mover$") then
			-- Two uneven samples, because one can meet the same spot before and after a turn.
			local from = part.Position
			world.run(0.7)
			local way = (part.Position - from).Magnitude
			world.run(0.45)
			way = math.max(way, (part.Position - from).Magnitude)
			assert(way > 0.2, "Moving step stands still: " .. part.Name)
			movers += 1
			if movers > 3 then
				break
			end
		end
	end
	evidence.gatesPassed, evidence.falls = gates, rescued
	evidence.checkpointRespawns = rescued
	evidence.routesFinished = 0
	for _ in finished do
		evidence.routesFinished += 1
	end
end

local roles = config.systems["world/areas"]
if roles then
	local function coins(): number
		return p:GetAttribute("Coins") or 0
	end
	local byRole: { [string]: { any } } = {}
	for _, room in config.world.rooms do
		-- What finds open and not coins is tried in check-finds.
		if room.id == roles.sealed then
			continue
		end
		byRole[room.area.role] = byRole[room.area.role] or {}
		table.insert(byRole[room.area.role], map:FindFirstChild(room.id))
	end
	local function approach(part: any): boolean
		world.move(p, part.Position + Vector3.new(0, 3, 0))
		world.run(0.1)
		return world.use(p, part)
	end
	local fields, market = byRole.collect, byRole.sell and byRole.sell[1]
	if fields and market then
		local cap = roles.bag
		local start = world.now
		local income, trips = 0, 0
		local function gather()
			for _ = 1, 40 do
				for _, field in fields do
					for _, part in field:GetChildren() do
						if part.Name:match("^Node%d+$") and (p:GetAttribute("Bag") or 0) < cap then
							approach(part)
							world.run(1.2)
						end
					end
				end
				if (p:GetAttribute("Bag") or 0) >= cap then
					break
				end
				world.run(1)
			end
			assert(p:GetAttribute("Bag") == cap, "Bag never fills")
			world.run(6)
			local before = coins()
			assert(approach(market:FindFirstChild("Sell")), "Sell pad does not react")
			assert(coins() == before + cap * roles.value and p:GetAttribute("Bag") == 0, "Sale pays the wrong amount")
			income += coins() - before
			trips += 1
			world.run(6)
		end
		local lock = byRole.unlock and byRole.unlock[1]
		if lock then
			local rare = lock:FindFirstChild("Rare0")
			approach(rare)
			assert((p:GetAttribute("Bag") or 0) == 0, "Locked goods can be taken without paying")
		end
		gather()
		evidence.secondsToFirstSale = math.floor(world.now - start)
		if lock then
			while coins() < roles.unlockPrice and trips < 60 do
				gather()
			end
			assert(approach(lock:FindFirstChild("Price")) and p:GetAttribute("Open_" .. lock.Name), "Area cannot be unlocked")
			evidence.secondsToUnlock = math.floor(world.now - start)
			approach(lock:FindFirstChild("Rare0"))
			assert(p:GetAttribute("Bag") == math.min(5, cap), "Rare goods give nothing")
		end
		evidence.trips = trips
	end
	local plots = byRole.plot
	if plots then
		local q = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
		assert(approach(plots[1]:FindFirstChild("Claim")), "Claim pad does not react")
		local before = coins()
		world.run(8)
		assert(coins() > before, "Claimed plot earns nothing")
		-- A second player must not take over the plot.
		world.move(q, plots[1]:FindFirstChild("Claim").Position + Vector3.new(0, 3, 0))
		world.use(q, plots[1]:FindFirstChild("Claim"))
		world.run(8)
		assert((q:GetAttribute("Coins") or 0) == 0, "Plot pays two owners")
		local function stages(): number
			local n = 0
			for _, part in plots[1]:GetChildren() do
				if part.Name:match("^Stage%d+_Body$") and part.Transparency == 0 then
					n += 1
				end
			end
			return n
		end
		local first = stages()
		for _ = 1, 400 do
			if stages() > first + 1 then
				break
			end
			world.run(3)
			approach(plots[1]:FindFirstChild("Upgrade"))
		end
		assert(stages() > first, "The building never grows")
		world.leave(p)
		world.run(2)
		world.use(q, plots[1]:FindFirstChild("Claim"))
		world.run(8)
		assert((q:GetAttribute("Coins") or 0) > 0, "Plot stays taken after its owner left")
		evidence.plots = #plots
	end
end
if config.systems["vehicle/garage"] then
	local n = 0
	for _, seat in world.workspace:GetDescendants() do
		if seat.ClassName == "Seat" then
			assert(seat:GetAttribute("Drive"), "Vehicle without control")
			n += 1
		end
	end
	assert(n > 0, "No vehicle on the start grid")
	-- One gets in at the door, sits behind the dials and gets out beside it.
	local driver = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
	for _, seat in world.workspace:GetDescendants() do
		if seat.ClassName == "Seat" and seat:GetAttribute("Garage") and not seat.Occupant then
			local handle = nil
			for _, node in seat.Parent:GetDescendants() do
				handle = if node.ClassName == "ProximityPrompt" then node.Parent else handle
			end
			assert(handle, "Nobody finds a door on the vehicle")
			world.move(driver, handle.Position + Vector3.new(3, 0, 0))
			assert(world.use(driver, handle), "The door cannot be used")
			world.run(1.5)
			local h = driver.Character:FindFirstChildOfClass("Humanoid")
			assert(h.SeatPart == seat, "The door leads to no seat")
			assert(not handle:FindFirstChildOfClass("ProximityPrompt").Enabled, "A second driver may climb in")
			world.system("vehicle/garage"):Out(driver)
			world.run(1.5)
			local gap = (driver.Character.PrimaryPart.Position - seat.Position) * Vector3.new(1, 0, 1)
			assert(not seat.Occupant and gap.Magnitude > 2.5, "Whoever gets out stands in the vehicle")
			break
		end
	end
	world.leave(driver)
	evidence.vehicles = n
end
if config.systems["vehicle/flights"] then
	local pilot = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
	world.run(1)
	local seat = nil
	for _, s in world.workspace:GetDescendants() do
		if s.ClassName == "Seat" and s:GetAttribute("Flight") and not s.Occupant then
			seat = s
			break
		end
	end
	assert(seat, "No plane is ready")
	world.move(pilot, seat.Position)
	world.sit(pilot, seat)
	world.run(1)
	local first = pilot:GetAttribute("GoalAt")
	assert(first, "The pilot gets no destination")
	local before = pilot:GetAttribute("Coins") or 0
	-- The pilot leaves the field first, so round trips count as well.
	world.fly(pilot, seat, first + Vector3.new(400, 0, 400), 6)
	world.fly(pilot, seat, spawn.Position, 6)
	assert((pilot:GetAttribute("Coins") or 0) == before, "Landing anywhere pays")
	world.fly(pilot, seat, first, 40)
	assert((pilot:GetAttribute("Coins") or 0) == before, "A crash pays like a landing")
	world.fly(pilot, seat, first, 6)
	local pay = (pilot:GetAttribute("Coins") or 0) - before
	assert(pay > 0, "A gentle landing on the strip pays nothing")
	world.fly(pilot, seat, pilot:GetAttribute("GoalAt"), 6)
	assert((pilot:GetAttribute("Coins") or 0) > before + pay, "The next flight pays nothing")
	evidence.flights = pilot:GetAttribute("Flights")
	evidence.safeLandings = evidence.flights
	world.sit(pilot, nil)
	world.leave(pilot)
end
if config.systems["player/launch"] then
	(launches :: any)(world, config, map, spawn, evidence)
end
if config.systems["player/stride"] then
	(strides :: any)(world, config, map, spawn, evidence)
end
for _, mode in { "contest", "survive" } do
	if config.systems["core/" .. mode] then
		world.move(p, spawn.Position + Vector3.new(0, 3, 0));
		(rounds :: any)[mode](world, config, map, spawn, evidence)
	end
end
assert(#world.errors == 0, world.errors[1])
assert(#world.warnings == 0, world.warnings[1])
evidence.simulatedSeconds = math.floor(world.now)
print("RISEBRICK_SITE " .. serde.encode("json", evidence))
