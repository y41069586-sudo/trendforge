return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local boarded, left, started, arrived, finished = t.hear(S.Boarded), t.hear(S.Left), t.hear(S.Started), t.hear(S.Arrived), t.hear(S.Finished)
	local props = t.world.workspace.Props
	local rounds = 0
	local function ride(seconds: number, done: () -> any): boolean
		for _ = 1, math.ceil(seconds * 20) do
			t.run(0.05)
			if done() then
				return true
			end
		end
		return false
	end
	for _, one in cfg.tracks do
		assert(not one.drawn or props:FindFirstChild("Track_" .. one.key), "There are no rails")
		local car = props:FindFirstChild("Car_" .. one.key)
		assert(car, "There is no car")
		if one.always then
			ride(one.wait + 60, function()
				return S:Where(one.key).state == "waits" and arrived.n > 0
			end)
		end
		local n, b = started.n, boarded.n
		local seat = S:Where(one.key).at
		t.world.move(p, car:GetPivot().Position + V.new(0, 2, 3))
		t.world.use(p, car.PrimaryPart)
		t.run(0.4)
		assert(boarded.n == b + 1 and p:GetAttribute("OnRails") == one.key and S:Riders(one.key)[1] == p, `Nobody can get into {one.key}`)
		if one.kind == "cart" then
			t.run(one.wait + 1)
			assert(S:Where(one.key).state ~= "runs", "A cart goes by itself")
			S:Speed(one.key, one.speed)
		end
		local passed, top, far = 0, 0, 0
		S:Mark(one.key, 0.5, function()
			passed += 1
		end)
		local before = finished.n
		assert(ride(one.wait + 120, function()
			local w = S:Where(one.key)
			top = math.max(top, w.speed)
			far = math.max(far, (w.at - seat).Magnitude)
			local gap = (car:GetPivot().Position - w.at).Magnitude
			assert(gap < 0.5, `The car is {gap} beside its rails`)
			return finished.n > before
		end), `{one.key} never arrives`)
		assert(started.n > n and passed >= 1 and far > 10 and top > 5, `{one.key} hardly moves: {far} studs, {top}`)
		if one.kind == "coaster" then
			assert(top > one.speed or top >= one.most, "It never gets quicker than at the start")
		end
		if one.gives[1] and one.gives[1].kind == "coins" then
			assert(t.coins(p) >= one.gives[1].amount, "A ride brings nothing")
		end
		local l = left.n
		S:Out(p)
		t.run(0.5)
		assert(left.n == l + 1 and p:GetAttribute("OnRails") == nil, "Nobody gets out")
		rounds += 1
		if not one.always and one.kind ~= "cart" then
			-- Empty again it waits for the next one.
			t.run(one.wait + 2)
			assert(S:Where(one.key).state == "waits", "It goes with nobody in it")
		end
		S:Stop(one.key)
	end
	assert(q:GetAttribute("OnRails") == nil, "Somebody rides who never got in")
	return { rounds = rounds }
end
