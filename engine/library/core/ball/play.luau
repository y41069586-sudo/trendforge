return function(t: any)
	local S, p, q, cfg, V, C = t.it, t.p, t.q, t.cfg, t.roblox.Vector3, t.roblox.CFrame
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local kicked, scored, over, snatched = t.hear(S.Kicked), t.hear(S.Scored), t.hear(S.Over), t.hear(S.Snatched)
	local o = cfg.fields[1]
	t.go(p, o.middle)
	t.go(q, o.middle)
	t.wait("two teams", 5, function()
		return S:In(p) and S:In(q)
	end)
	local _, a = S:In(p)
	local _, b = S:In(q)
	assert(a ~= b, "All are in one team")
	t.wait("the match", 5, function()
		local _, phase = S:Score(o.key)
		return phase == "Playing"
	end)
	local ball = S:Ball(o.key)
	assert(not t.ask(p, "ballhit", { x = 0, y = 0, z = -1, charge = 1 }) or o.kind == "kick", "The ball is hit from anywhere")
	t.world.move(p, ball.Position + V.new(0, 1, 2))
	t.run(0.1)
	assert(t.ask(p, "ballhit", { x = 0, y = 0.2, z = -1, charge = 1 }), "The ball cannot be hit")
	assert(kicked.n == 1 and ball.AssemblyLinearVelocity.Magnitude > o.power * 0.8, "The ball does not fly")
	if o.kind == "hold" then
		t.run(1)
		t.world.move(p, ball.Position + V.new(0, 0, 1))
		t.run(0.3)
		assert(p:GetAttribute("HasBall"), "Nobody takes the ball")
		t.world.move(q, ball.Position + V.new(0, 0, -1))
		t.run(cfg.safe + 0.2)
		assert(t.ask(q, "ballhit", { x = 0, y = 0, z = -1, charge = 1 }) and snatched.n == 1 and q:GetAttribute("HasBall"), "Nobody can snatch it")
		t.world.move(p, ball.Position + V.new(0, 0, 1))
		t.run(cfg.safe + 0.2)
		t.ask(p, "ballhit", { x = 0, y = 0, z = -1, charge = 1 })
		t.ask(p, "ballhit", { x = 0, y = 0, z = -1, charge = 1 })
	end
	local n = 0
	while over.n == 0 do
		n += 1
		assert(n <= o.limit, "The match does not end at its limit")
		t.wait("the kick-off", 6, function()
			local _, phase = S:Score(o.key)
			return phase == "Playing"
		end)
		-- There is no physics here, so the ball is led through the goal of the others.
		local goal = S:Goal(o.key, b)
		local way = if o.up > 0 then V.new(0, o.high + 1, 0) else goal.LookVector * (o.deep + 3)
		ball.CFrame = C.new(goal.Position + way)
		t.run(0.1)
		ball.CFrame = C.new(goal.Position - way)
		t.run(0.1)
		assert(scored.n == n and scored.last[3] == a, "A goal is not counted")
		if n < o.limit then
			t.run(1)
		else
			t.run(4)
		end
	end
	assert(over.last[2] == a, "The wrong team wins")
	return { goals = scored.n }
end
