return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	local targets, kit = t.server("core/targets"), t.server("core/kit")
	t.wait("armies", 10, function()
		return p:GetAttribute("SquadOrder") and q:GetAttribute("SquadOrder")
	end)
	t.bare()
	local joined, lost = t.hear(S.Joined), t.hear(S.Lost)
	for _, unit in S:Units(p) do
		S:Home(p, unit.key)
	end
	local near, far = nil, nil
	for _, k in cfg.kinds do
		if k.damage > 0 and k.reach <= 10 then
			near = near or k
		elseif k.damage > 0 then
			far = far or k
		end
	end
	local first = near or far
	t.rich(p, 1000000)
	t.world.move(p, t.spawn.Position + V.new(0, 0, 14))
	t.world.move(q, t.spawn.Position + V.new(0, 0, -60))
	t.run(0.3)
	local coins = t.coins(p)
	assert(t.ask(p, "shelf", { id = "Squad", row = first.key, act = "buy" }) and joined.n == 1 and t.coins(p) == coins - first.price, "Nobody joins")
	t.run(0.5)
	assert(#S:Units(p) == 1, "The unit does not come")
	if far and far ~= first then
		S:Give(p, far.key)
	end
	t.fits("Toolbar")
	-- It follows, and waits where it is sent.
	local root = t.root(p)
	t.world.move(p, root.Position + V.new(30, 0, 0))
	t.run(4)
	local one = S:Units(p)[1]
	assert((one.w.at - t.root(p).Position).Magnitude < 20, "It stays behind")
	local goal = kit:Ground(t.root(p).Position + V.new(-20, 0, 0))
	assert(t.ask(p, "squad", { order = "go", x = goal.X, y = goal.Y, z = goal.Z }), "It takes no orders")
	t.run(4)
	assert((one.w.at - goal).Magnitude < 12, `It does not go there: {one.w.at} and {goal}`)
	t.world.move(p, goal + V.new(0, 3, 40))
	t.run(2)
	assert((one.w.at - goal).Magnitude < 12, "It leaves its place")
	assert(not t.ask(q, "squad", { order = "attack", x = 0, y = 0, z = 0 }), "Somebody without an army gives orders")
	-- It sees an enemy and fights, for its leader, and nobody hurts the own side.
	local dummy = kit:Make("Table", t.roblox.CFrame.new(goal + V.new(0, 0, -12)), 1, true)
	targets:Add(dummy, { health = 60, team = "wild", radius = 2 })
	assert(not targets:Hostile(one.w.model, p) and not targets:Hostile(p, one.w.model), "It is against its own leader")
	local fell = t.hear(targets.Fell)
	t.ask(p, "squad", { order = "attack", x = 0, y = 0, z = 0 })
	t.wait("the enemy falls", 25, function()
		return not targets:Alive(dummy)
	end)
	assert(fell.last[1] == dummy, "Something else fell")
	t.client.settle()
	assert(not far or t.mine.Shots > 0, "Nobody sees the shots")
	dummy:Destroy()
	-- It can fall and comes back.
	local health = targets:Health(one.w.model)
	S:Strong(p, "probe", 2)
	assert(math.abs(targets:Health(one.w.model) - health * 2) < 0.01, "An upgrade does nothing")
	S:Strong(p, "probe", nil)
	local n = #S:Units(p)
	targets:Hurt(one.w.model, 1e9, { kind = "probe" })
	t.run(0.3)
	assert(lost.n == 1 and #S:Units(p) == n - 1, "It does not fall")
	if cfg.back > 0 then
		t.run(cfg.back + 1)
		assert(#S:Units(p) == n, "It does not come back")
	end
	-- No more than there is room for.
	for _ = 1, cfg.room + 1 do
		S:Give(p, first.key)
	end
	t.run(0.5)
	assert(#S:Units(p) <= cfg.room and not S:Buy(p, first.key), "More than there is room for")
	local have = #S:Units(p)
	assert(S:Home(p, first.key) and #S:Units(p) == have - 1, "Nobody goes home")
	t.leave(p)
	t.run(0.5)
	assert(#S:Units(p) == 0, "An army without its leader")
	return { joined = joined.n }
end
