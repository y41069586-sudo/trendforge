return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.bare()
	local started, stopped, worked = t.hear(S.Started), t.hear(S.Stopped), t.hear(S.Worked)
	local far = t.spawn.Position + V.new(0, 400, 0)
	t.world.move(t.q, far)
	local seen = 0
	for _, one in cfg.machines do
		local model = S:Model(one.key)
		local at = model:GetPivot().Position
		-- Everything it needs runs first.
		for _, other in if one.needs == "" then {} else one.needs:split(" ") do
			S:Set(other, true, p)
		end
		local kind = one.switch.kind
		if kind == "button" or kind == "lever" then
			S:Set(one.key, false)
			t.run(0.3)
			local knob = t.world.workspace:FindFirstChild("Switch" .. one.key, true)
			t.world.move(p, knob.Position + V.new(0, 1, -3))
			local n = started.n
			t.world.use(p, knob)
			t.run(0.3)
			assert(S:Running(one.key) and started.n == n + 1 and started.last[2] == p, one.key .. " does not start")
		elseif kind == "near" then
			t.world.move(p, far)
			t.run(0.5)
			assert(not S:Running(one.key), one.key .. " runs for nobody")
			t.world.move(p, at + V.new(0, 3, math.min(4, one.switch.radius / 2)))
			t.run(0.5)
			assert(S:Running(one.key), one.key .. " does not open by itself")
		else
			S:Set(one.key, true, p)
		end
		-- What opens lets people through, what moves does so on the screen.
		if not S:Running(one.key) then
			continue
		end
		for _, move in one.moves do
			local part = model:FindFirstChild("P" .. move.parts:match("%d+"))
			local before = part.CFrame
			if move.kind == "slide" or move.kind == "open" then
				assert(not part.CanCollide, one.key .. " is open and lets nobody through")
			elseif move.kind ~= "blink" and move.kind ~= "shake" then
				t.world.move(p, at + V.new(0, 5, 14))
				t.run(move.seconds * 0.3)
				t.client.settle()
				seen += if part.CFrame ~= before then 1 else 0
			end
		end
		if one.hurt > 0 then
			t.human(p).Health = 100
			local part = model:FindFirstChild("P" .. one.moves[1].parts:match("%d+"))
			t.world.move(p, part.Position)
			t.run(1)
			assert(t.human(p).Health < 100, one.key .. " hurts nobody")
			t.human(p).Health = 100
		end
		t.world.move(p, far)
		if one.every > 0 then
			local coins = t.coins(p)
			S:Set(one.key, false)
			S:Set(one.key, true, p)
			t.run(one.every + 0.5)
			assert(worked.n > 0, one.key .. " does no work")
			if one.gives[1] and one.gives[1].kind == "coins" then
				assert(t.coins(p) > coins, "Its work pays nobody")
			end
		end
	end
	-- Without what it needs it stands still, and comes back with it.
	for _, one in cfg.machines do
		local other = one.needs:match("%S+")
		if other then
			t.world.move(p, S:Model(one.key):GetPivot().Position + V.new(0, 3, 3))
			S:Set(one.key, true, p)
			S:Set(other, true, p)
			t.run(0.5)
			assert(S:Running(one.key), one.key .. " does not run with all it needs")
			S:Set(other, false)
			assert(S:On(one.key) and not S:Running(one.key) and stopped.n > 0, one.key .. " runs without " .. other)
		end
	end
	assert(seen > 0, "Nothing moves on the screen")
	return { started = started.n, worked = worked.n }
end
