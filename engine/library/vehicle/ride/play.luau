return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local on, gone = t.hear(S.On), t.hear(S.Gone)
	local kit = t.server("core/kit")
	local home = t.spawn.Position
	S:Off(p)
	-- A ride thinks with every frame, so time goes by in small steps.
	local function ride(seconds: number)
		for _ = 1, math.ceil(seconds * 20) do
			t.run(0.05)
		end
	end
	local function place(k: any): any
		if k.on == "water" then
			return kit:Spot(cfg.waters[1].spot).Position + V.new(0, 3, cfg.waters[1].radius * 0.8)
		end
		return home + V.new(8, 3, 4)
	end
	for _, k in cfg.kinds do
		if k.on == "water" and #cfg.waters == 0 then
			continue
		end
		t.human(p).MoveDirection = V.zero
		t.go(p, place(k))
		t.run(0.3)
		if k.locked then
			S:Give(p, k.key)
		else
			if k.price > 0 then
				t.rich(p, k.price)
			end
			local coins = t.coins(p)
			assert(S:Mine(p) == k.key or t.ask(p, "shelf", { id = "Rides", row = k.key, act = "take" }), "Nobody can have " .. k.key)
			assert(t.coins(p) == coins - k.price, k.key .. " costs something else")
		end
		local n = on.n
		assert(t.ask(p, "ride", { act = "call" }) and on.n == n + 1 and S:Riding(p) == k.key, "Nobody gets on " .. k.key)
		t.client.settle()
		ride(0.8)
		local from, rolled, legs = t.root(p).Position, t.mine.Rolled, t.mine.Legs
		t.human(p).MoveDirection = V.new(0, 0, -1)
		ride(1.2)
		local way = t.root(p).Position - from
		assert(way.Z < -k.speed * 0.35 and math.abs(way.X) < 8, `{k.key} does not go: {way}`)
		assert(k.wheels == "" or t.mine.Rolled > rolled + 5, "Its wheels stand still")
		assert(k.limbs == "" or t.mine.Legs > legs, "Its legs stand still")
		local floor = if k.on == "water" then kit:Spot(cfg.waters[1].spot).Position.Y + cfg.waters[1].high else kit:Ground(t.root(p).Position).Y
		assert(math.abs(t.root(p).Position.Y - floor - k.seat) < 1.5, `{k.key} is {t.root(p).Position.Y - floor} above the ground`)
		if k.on == "water" then
			-- It stops at the shore.
			t.human(p).MoveDirection = V.new(0, 0, 1)
			ride(6)
			local spot = kit:Spot(cfg.waters[1].spot).Position
			assert(((t.root(p).Position - spot) * V.new(1, 0, 1)).Magnitude < cfg.waters[1].radius + 2, "It climbs the shore")
		end
		if k.boost > 1 then
			t.fits("Toolbar")
		end
		t.human(p).MoveDirection = V.zero
		assert(t.ask(p, "ride", { act = "call" }) and not S:Riding(p) and not t.mine:State(), "Nobody gets off")
	end
	-- Upgrades are felt.
	local land
	for _, k in cfg.kinds do
		land = if k.on ~= "water" and not k.locked and k.price == 0 then k else land
	end
	if land then
		t.go(p, place(land))
		S:Use(p, land.key)
		S:Faster(p, "probe", { speed = 2, pull = 4 })
		t.client.settle()
		t.human(p).MoveDirection = V.new(-1, 0, 0)
		ride(1.1)
		assert(t.mine:State().v > land.speed * 1.5, "An upgrade does nothing")
		S:Faster(p, "probe", nil)
		t.human(p).MoveDirection = V.zero
		ride(1)
		if land.seats > 1 then
			t.world.move(q, t.root(p).Position + V.new(0, 0, 3))
			t.world.use(q, t.root(p))
			assert(q:GetAttribute("RideWith") == p.UserId, "Nobody can sit behind")
			t.ask(q, "ride", { act = "call" })
			assert(q:GetAttribute("RideWith") == nil, "Nobody gets off from behind")
		end
		S:Off(p)
	end
	-- One that stands there is for anybody and comes back.
	local stand = cfg.stands[1]
	if stand then
		local function standing(): any
			return t.world.workspace.Props:FindFirstChild("Ride_" .. stand.kind)
		end
		t.wait("a ride that stands there", cfg.back + 3, standing)
		local model = standing()
		t.go(q, model:GetPivot().Position + V.new(0, 3, 3))
		t.world.use(q, model.PrimaryPart)
		assert(S:Riding(q) == stand.kind and not standing(), "Nobody can take it")
		t.die(q)
		t.run(0.5)
		assert(not S:Riding(q), "Somebody who fell rides on")
		t.run(cfg.back + 1)
		assert(standing(), "It does not come back")
	end
	assert(gone.n >= 1, "Nobody left")
	return { rides = on.n }
end
