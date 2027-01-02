return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local began, ended = t.hear(S.Began), t.hear(S.Ended)
	for _, k in cfg.kinds do
		if k.level > 1 then
			continue
		end
		if k.price > 0 then
			t.rich(p, k.price)
		end
		assert(t.ask(p, "flybuy", { key = k.key }), k.key .. " cannot be used")
		if k.model ~= "" then
			assert(p.Character:FindFirstChild("Flight"), "Nobody sees what they fly with")
		end
		local n = ended.n
		assert(t.ask(p, "fly", { on = true }) and S:Flying(p), "Nobody takes off")
		t.human(p).MoveDirection = V.new(0, 0, -1)
		local from = t.root(p).Position
		t.run(2)
		assert((t.root(p).Position - from).Magnitude > k.speed * 0.5, "It stands in the air: " .. (t.root(p).Position - from).Magnitude)
		t.human(p).MoveDirection = V.zero
		if k.fuel > 0 and k.fuel < 60 then
			t.run(k.fuel + 1)
			assert(not S:Flying(p) and ended.n == n + 1, "It never runs out")
			t.run(k.fuel / k.refill + 1)
		else
			assert(t.ask(p, "fly", { on = false }) and not S:Flying(p), "Nobody lands")
		end
		t.go(p, t.spawn.Position)
		t.run(0.5)
	end
	assert(t.ask(p, "fly", { on = true }), "It cannot be flown again")
	t.die(p)
	assert(not S:Flying(p), "A new body flies on")
	return { flights = began.n }
end
