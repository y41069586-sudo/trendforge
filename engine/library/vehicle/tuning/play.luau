return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and p:GetAttribute("OnRails") == nil
	end)
	t.run(0.5)
	local ride = t.server("vehicle/ride")
	ride:Off(p)
	local tuned = t.hear(S.Tuned)
	local function drive(seconds: number)
		for _ = 1, math.ceil(seconds * 20) do
			t.run(0.05)
		end
	end
	local function top(): number
		t.human(p).MoveDirection = V.zero
		t.go(p, t.spawn.Position + V.new(8, 3, 4))
		ride:Off(p)
		local key
		for _, k in ride.cfg.kinds do
			key = key or (if k.on ~= "water" then k.key else nil)
		end
		ride:Use(p, key)
		t.client.settle()
		drive(0.6)
		t.human(p).MoveDirection = V.new(0, 0, -1)
		drive(2)
		local v = t.client.system("vehicle/ride"):State().v
		t.human(p).MoveDirection = V.zero
		ride:Off(p)
		return v
	end
	local full = function()
		S:Fill(p, 1)
		S:Repair(p, 1)
	end
	full()
	-- A part costs its price, makes it quicker and ends at its top.
	local before = top()
	for _, part in cfg.parts do
		full()
		-- Enough for all its levels: the prices are read, not guessed.
		for level = 0, part.levels - 1 do
			t.rich(p, S.rules.price(part, level))
		end
		local coins = t.coins(p)
		local level = S:Level(p, part.key)
		assert(t.ask(p, "shelf", { id = "Tuning", row = part.key, act = "up" }) and S:Level(p, part.key) == level + 1, `Nobody gets {part.key}: level {S:Level(p, part.key)} from {level}, {coins} coins`)
		assert(t.coins(p) == coins - S.rules.price(part, level), "It costs something else")
		for _ = 1, part.levels do
			S:Buy(p, part.key)
		end
		assert(S:Level(p, part.key) == part.levels and not S:Buy(p, part.key), "It has no top")
		if part.does == "speed" then
			assert(top() > before * 1.05, "A better engine is not quicker")
		end
	end
	assert(tuned.n >= #cfg.parts, "Nobody hears of it")
	-- Driving uses it up, an empty one crawls, and it is filled for coins.
	if cfg.tank > 0 then
		t.rich(p, math.max(1, cfg.fuelPrice))
		full()
		local quick = top()
		assert(p:GetAttribute("Fuel") < 1, "Driving costs nothing")
		S:Fill(p, -1)
		assert(top() < quick * 0.5, "An empty one is as quick")
		local pump = t.server("core/kit"):Spot(string.match(cfg.pumps, "%S+")).Position
		for _, part in t.world.workspace.Props:GetChildren() do
			if part.Name == "Service" and (part.Position - pump).Magnitude < 4 then
				local coins = t.coins(p)
				t.world.move(p, pump + V.new(0, 3, 4))
				t.world.use(p, part)
				assert(p:GetAttribute("Fuel") == 1 and t.coins(p) == coins - cfg.fuelPrice, "Nobody can fill up")
			end
		end
	end
	if cfg.wears > 0 then
		full()
		local worn = t.hear(S.Worn)
		S:Hurt(p, 0.5)
		assert(p:GetAttribute("Condition") == 0.5, "A crash does nothing")
		S:Hurt(p, 1)
		assert(worn.n == 1, "Nobody says that it is worn out")
		full()
	end
	local paint = cfg.paints[1]
	if paint then
		t.rich(p, math.max(1, paint.price))
		assert(t.ask(p, "shelf", { id = "Tuning", row = "#" .. paint.key, act = "paint" }) and p:GetAttribute("VehiclePaint") == paint.color, "Nobody can paint")
		local coins = t.coins(p)
		S:Paint(p, paint.key)
		assert(t.coins(p) == coins, "It is paid twice")
		top()
		ride:Use(p, ride:Mine(p) or ride.cfg.kinds[1].key)
		t.client.settle()
		t.run(0.2)
		local wears = false
		for _, part in t.world.workspace:GetDescendants() do
			if part:IsA("BasePart") and part.Parent.Name == "Ride" and part.Color == t.roblox.Color3.fromHex(paint.color) then
				wears = true
			end
		end
		assert(wears or ride.cfg.kinds[1].limbs ~= "", "Nothing wears the paint")
		ride:Off(p)
	end
	-- It is there again after coming back.
	local part, id = cfg.parts[1], p.UserId
	if part then
		t.leave(p)
		local again = t.join(id)
		t.wait("a profile", 15, function()
			return t.saved(again)
		end)
		t.run(0.2)
		assert(S:Level(again, part.key) == part.levels, "It is gone")
	end
	return { tuned = tuned.n }
end
