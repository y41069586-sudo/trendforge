--!strict
-- Plays launches like a player with good but not perfect timing: launch, carry the
-- find home, earn, train, buy and reach the next zones. A second player and a
-- player who leaves must not disturb a pen.
return function(world: any, config: any, map: any, spawn: any, evidence: { [string]: any })
	local r = require("./emulator").roblox
	local Vector3 = r.Vector3
	local p = world.join(spawn.CFrame + Vector3.new(0, 3, 0))
	world.run(1)
	local launch = world.system("player/launch")
	local pens = world.system("economy/collection")
	local gym = world.system("player/training")
	local kinds = config.systems["economy/collection"].kinds
	local zones = config.world.site.zones
	local period = config.systems["player/launch"].period
	local pads: { any } = {}
	for _, room in config.world.rooms do
		if room.area.role == "launch" then
			for _, part in map:FindFirstChild(room.id):GetChildren() do
				if part.Name:match("^Launch%d+$") then
					table.insert(pads, part)
				end
			end
		end
	end
	assert(#pads > 0, "No pad to launch from")
	local last: any = nil
	launch.Landed:Connect(function(who, find, tier, odds)
		if who == p then
			assert(odds >= 1 and tier.name, "Find without a rarity")
			last = find
		end
	end)
	local grade: any = nil
	local serial = 0
	launch.Released:Connect(function(who, g)
		if who == p then
			grade = g
		end
	end)
	local began = world.now
	local function coins(): number
		return p:GetAttribute("Coins") or 0
	end
	-- Presses at a share of the way up: 1 is the best moment.
	local function throw(at: number): any
		local pad = pads[1]
		last, grade = nil, nil
		world.move(p, pad.Position + Vector3.new(0, 3, 0))
		world.run(0.1)
		world.sent = {}
		assert(world.use(p, pad), "The pad does not react")
		world.run(period / 2 * at + period)
		local bus = world.game:GetService("ReplicatedStorage").Trendforge.RisebrickBus
		serial += 1
		bus.OnServerEvent.fire(p, serial, "release", { at = world.workspace:GetServerTimeNow() })
		world.run(0.1)
		assert(grade, "Letting go does nothing")
		-- Something may still happen on the way into the hands, like catching it.
		for _ = 1, 30 do
			world.run(1)
			if last and p:GetAttribute("Carrying") then
				break
			end
		end
		assert(last, "A launch brings no find")
		assert(p:GetAttribute("Carrying"), "The find is not carried")
		return last
	end
	local function home()
		local at = p:GetAttribute("GoalAt")
		assert(at and p:GetAttribute("Objective"):find("home"), "Nothing leads a carrying player home")
		world.move(p, at + Vector3.new(0, 3, 0))
		world.run(0.2)
		for _, room in config.world.rooms do
			local drop = map:FindFirstChild(room.id):FindFirstChild("Drop")
			if drop and (drop.Position - at).Magnitude < 1 then
				assert(world.use(p, drop), "The pen takes nothing")
			end
		end
		world.run(0.3)
		assert(not p:GetAttribute("Carrying"), "The find is not placed")
	end
	throw(1)
	assert(grade.name == "Perfect", "The best moment is graded " .. grade.name)
	evidence.secondsToFirstFind = math.floor(world.now - began)
	-- Nobody launches with full hands.
	local held = last
	world.move(p, pads[1].Position + Vector3.new(0, 3, 0))
	world.use(p, pads[1])
	world.run(1)
	assert(pens:Carrying(p) == held, "A carried find gets lost")
	home()
	-- Where finds grow, a young one earns less and the full income comes with age.
	local growing = (pens.cfg.growSeconds or 0) > 0
	local full = kinds[held.kind].income
	assert(pens:Rate(p) >= (if growing then math.max(1, math.floor(full * pens.rules.young)) else full), "A placed find earns nothing")
	local before = coins()
	world.run(5.5)
	assert(coins() >= before + 5 * pens:Rate(p), "Income does not arrive")
	throw(0.4)
	assert(grade.name ~= "Perfect", "Poor timing is not graded")
	home()
	local launches = 2
	-- Then only the shown goals decide. Training happens at a station.
	local guard = 0
	while (p:GetAttribute("Zone") or 1) < math.min(4, #zones) and guard < 400 do
		world.run(1.1)
		-- A call to something else on this map is declined, it stops by itself.
		if type(p:GetAttribute("Led")) == "string" then
			world.run(2)
			continue
		end
		guard += 1
		local goal = p:GetAttribute("Objective")
		local at = p:GetAttribute("GoalAt")
		if goal:find("^Reach") or goal:find("legendary") then
			throw(0.93)
			home()
			launches += 1
		elseif at then
			world.move(p, at + Vector3.new(0, 3, 0))
			world.run(0.2)
			local used = false
			for _, prompt in world.prompts do
				if prompt.Parent and (prompt.Parent.Position - at).Magnitude < 1 then
					used = world.use(p, prompt.Parent) or used
				end
			end
			assert(used, "The goal leads to nothing usable: " .. goal)
			-- Later levels take longer than this, then the bar has to move.
			local power, points = gym:Power(p), p:GetAttribute("LevelPoints") or 0
			if goal:find("^Train") then
				world.run(20)
				assert(gym:Power(p) > power or gym:Power(p) == power and (p:GetAttribute("LevelPoints") or 0) > points, "Training changes nothing")
			end
		end
	end
	assert((p:GetAttribute("Zone") or 1) >= math.min(4, #zones), "Following the goals never reaches zone 4, stuck at " .. tostring(p:GetAttribute("Objective")))
	evidence.launches, evidence.zonesReached = launches, p:GetAttribute("Zone")
	evidence.minutesToZone4 = math.floor((world.now - began) / 6) / 10
	if growing then
		local young = pens:Rate(p)
		world.run(pens.cfg.growSeconds * 2)
		assert(pens:Rate(p) > young, "Nothing in the pen grows up")
	end
	-- Walking away ends training.
	world.move(p, spawn.Position + Vector3.new(0, 3, 0))
	world.run(3)
	local rest = gym:Power(p)
	world.run(5)
	assert(gym:Power(p) == rest, "Training continues from afar")
	-- A second player gets a pen of their own and cannot use this one.
	local q = world.join(spawn.CFrame + Vector3.new(4, 3, 0))
	world.run(2)
	assert(pens:Pen(q) and (pens:Pen(q) - pens:Pen(p)).Magnitude > 20, "Two players share a pen")
	local rate = pens:Rate(p)
	world.leave(p)
	world.run(2)
	assert(rate > 0 and pens:Rate(q) == 0, "Income moves to another player")
	-- A new player finds the pen empty.
	local s = world.join(spawn.CFrame + Vector3.new(0, 3, 4))
	world.run(2)
	assert(pens:Pen(s), "The pen of a player who left stays taken")
	world.leave(q)
	world.leave(s)
	world.run(1)
end
