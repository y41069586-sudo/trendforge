--!strict
-- Plays "every step makes you faster": runs over the real tiles at the walking
-- speed the game gives, only believes a jump that this speed can make, follows
-- the shown goals up to a new start and checks what stays.
return function(world: any, config: any, map: any, spawn: any, evidence: { [string]: any })
	local r = require("./emulator").roblox
	local Vector3 = r.Vector3
	local up = Vector3.new(0, 3, 0)
	local p = world.join(spawn.CFrame + up)
	world.run(1)
	local stride = world.system("player/stride")
	local gym = world.system("player/training")
	local rebirth = world.system("player/rebirth")
	local stages = config.systems["player/stride"].stages
	local routes: { [string]: any } = {}
	for _, route in config.world.site.routes do
		routes[route.id] = route
	end
	local human = p.Character:FindFirstChildOfClass("Humanoid")
	local root = p.Character.PrimaryPart
	local function coins(): number
		return p:GetAttribute("Coins") or 0
	end
	local serial = 0
	local function ask(topic: string, data: any): boolean
		serial += 1
		world.run(0.4)
		world.sent = {}
		world.game:GetService("ReplicatedStorage").Trendforge.RisebrickBus.OnServerEvent.fire(p, serial, topic, data)
		for _, row in world.sent do
			if row.player == p and row.args[1] == serial then
				return row.args[2] == true
			end
		end
		return false
	end
	local function walk(to: any)
		while (to - root.Position).Magnitude > 0.05 do
			local way = to - root.Position
			world.move(p, root.Position + way.Unit * math.min(way.Magnitude, human.WalkSpeed * 0.1))
			world.run(0.1)
		end
	end
	local function tiles(i: number): { any }
		local model = map:FindFirstChild(stages[i].route)
		local list = {}
		while true do
			local n = #list
			local tile = model:FindFirstChild(`Step{n}_Top`) or model:FindFirstChild(`Step{n}_Mover`)
			if not tile then
				return list
			end
			table.insert(list, tile)
		end
	end
	-- Air between the outlines of two tiles against what a jump at this speed covers.
	local function reaches(a: any, b: any, speed: number): boolean
		local gap = math.huge
		for _, pair in { { a, b }, { b, a } } do
			for t = -1, 1, 0.25 do
				for _, c in { { t, 1 }, { t, -1 }, { 1, t }, { -1, t } } do
					local at = pair[1].CFrame * (pair[1].Size / 2 * Vector3.new(c[1], 1, c[2]))
					local rel = pair[2].CFrame:PointToObjectSpace(at)
					local dx = math.max(0, math.abs(rel.X) - pair[2].Size.X / 2)
					local dz = math.max(0, math.abs(rel.Z) - pair[2].Size.Z / 2)
					gap = math.min(gap, math.sqrt(dx * dx + dz * dz))
				end
			end
		end
		local rise = b.Position.Y - a.Position.Y
		return gap <= speed * (50 + math.sqrt(math.max(0, 2500 - 392.4 * rise))) / 196.2
	end
	local function possible(i: number, speed: number): boolean
		local list = tiles(i)
		for n = 2, #list do
			if not reaches(list[n - 1], list[n], speed) then
				return false
			end
		end
		return true
	end
	local cleared: { [number]: number } = {}
	stride.Cleared:Connect(function(who, i)
		if who == p then
			cleared[i] = (cleared[i] or 0) + 1
		end
	end)
	local function run(i: number)
		assert(possible(i, human.WalkSpeed), `Stage {i} asks for jumps that Speed {gym:Power(p)} cannot make`)
		local list = tiles(i)
		local count = cleared[i] or 0
		local first, last = list[1], list[#list]
		local back = first.CFrame * Vector3.new(0, first.Size.Y / 2, 0)
		local ahead = (list[2].Position - first.Position) * Vector3.new(1, 0, 1)
		world.move(p, back + up - ahead.Unit * 6)
		world.run(0.3)
		for _, tile in list do
			walk(tile.CFrame * Vector3.new(0, tile.Size.Y / 2, 0) + up)
		end
		walk(root.Position + ((last.Position - list[#list - 1].Position) * Vector3.new(1, 0, 1)).Unit * 6)
		world.run(0.5)
		assert(cleared[i] == count + 1, `Stage {i} cannot be finished on foot`)
	end

	-- Each stage is closed by its gaps alone.
	for i = 2, #stages do
		local cfg = stride.cfg
		local need = stages[i].need
		local at = stride.rules.walk(need, cfg.soft, cfg.curve, cfg.top)
		assert(possible(i, at), `Stage {i} cannot be done at the speed it asks for`)
		local early = stride.rules.walk(stages[i - 1].need, cfg.soft, cfg.curve, cfg.top)
		assert(not possible(i, early), `Stage {i} is open at the speed of the one before`)
	end

	local began = world.now
	local start = human.WalkSpeed
	assert(math.abs(start - 16) < 0.1, "A new player is not at normal speed")
	run(1)
	evidence.secondsToFirstStage = math.floor(world.now - began)
	assert(human.WalkSpeed > start * 1.05, "Running does not make faster")
	assert(coins() >= stages[1].coins, "A stage pays nothing")
	-- Being put somewhere is not walking.
	local power = gym:Power(p)
	world.move(p, spawn.Position + up)
	world.run(1)
	assert(gym:Power(p) - power <= 2, "Being moved counts as steps")
	assert(not ask("travel", { stage = 3 }), "A closed stage can be travelled to")
	assert(ask("travel", { stage = 2 }), "An open stage cannot be travelled to")
	local gate = map:FindFirstChild(stages[2].route):FindFirstChild("Gate1")
	assert((root.Position - gate.Position).Magnitude < 24, "Travelling ends in the wrong place")
	assert(not ask("rebirth", {}), "A new start is free")

	local tiers = gym.cfg.tiers
	local guard = 0
	while guard < 400 do
		world.run(1.1)
		-- A call to something else on this map is declined, it stops by itself.
		if type(p:GetAttribute("Led")) == "string" then
			world.run(2)
			continue
		end
		guard += 1
		local goal = p:GetAttribute("Objective")
		local n = tonumber(goal:match("^Run stage (%d+)"))
		if n then
			assert(p:GetAttribute("GoalAt"), "Nothing shows the way to the stage")
			run(n)
		elseif goal:find("^Start over") then
			break
		else
			-- The best machine the money buys, then half a minute on it.
			local tier = gym:Tier(p)
			local want = if tiers[tier + 1] and coins() >= tiers[tier + 1].price then tier + 1 else tier
			local at = gym:Spot(want)
			assert(at and p:GetAttribute("GoalAt"), "Nothing shows where to train")
			world.move(p, at + up)
			world.run(0.2)
			for _, prompt in world.prompts do
				if prompt.Parent and (prompt.Parent.Position - at).Magnitude < 1 then
					world.use(p, prompt.Parent)
				end
			end
			assert(gym:Tier(p) == want, "The machine is not sold")
			local before = gym:Power(p)
			world.run(30)
			assert(gym:Power(p) > before, "Training changes nothing")
			world.move(p, spawn.Position + up)
			world.run(1.2)
			assert(not gym:Training(p), "Training continues from afar")
		end
	end
	evidence.minutesToRebirth = math.floor((world.now - began) / 6) / 10
	local best = 0
	for i in cleared do
		best = math.max(best, i)
	end
	evidence.stagesCleared = best
	assert(p:GetAttribute("Objective"):find("^Start over"), "The goals never lead to a new start, stuck at " .. tostring(p:GetAttribute("Objective")))

	local money, tier, factor = coins(), gym:Tier(p), gym:Factor(p)
	assert(ask("rebirth", {}), "The new start is refused")
	world.run(1.2)
	assert(gym:Power(p) < 5 and human.WalkSpeed < 18, "A new start keeps the speed")
	assert(coins() == money and gym:Tier(p) == tier, "A new start takes what was bought")
	assert(gym:Factor(p) > factor and p:GetAttribute("Rebirths") == 1, "A new start brings no bonus")
	assert(stride:Stage(p) == 1, "The stages stay done after a new start")
	assert(p:GetAttribute("RebirthNeed") > rebirth.cfg.need, "The next new start costs the same")
	assert(not ask("rebirth", {}), "Two new starts for one price")
	evidence.rebirths = 1
	world.move(p, spawn.Position + up)
	world.run(1)
	local from = gym:Power(p)
	walk(spawn.Position + up + Vector3.new(0, 0, 16))
	world.run(0.5)
	evidence.stepsAfterRebirth = gym:Power(p) - from
	assert(evidence.stepsAfterRebirth >= 6, "The bonus does not reach the steps")
	-- Everybody has a speed of their own.
	local q = world.join(spawn.CFrame + Vector3.new(6, 3, 0))
	world.run(1)
	assert(gym:Power(q) == 0 and stride:Walk(q) == 16, "Speed moves to another player")
	world.leave(p)
	world.leave(q)
	world.run(1)
end
