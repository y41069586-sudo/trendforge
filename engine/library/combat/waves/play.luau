return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.bare()
	local targets = t.server("core/targets")
	local began, cleared, lost = t.hear(S.Began), t.hear(S.Cleared), t.hear(S.Lost)
	local came = t.hear(S.Came)
	S:Begin()
	t.wait("the first wave", cfg.first + 3, function()
		return began.n == 1 and came.n > 0
	end)
	local coins, beaten = t.coins(p), 0
	t.wait("the end of the first wave", 180, function()
		for _, w in t.server("npc/walkers"):List() do
			if targets:Alive(w.model) then
				targets:Hurt(w.model, 1e9, { by = p })
				beaten += 1
			end
		end
		return cleared.n == 1
	end)
	local groups = t.world.system("combat/waves").rules.plan(cfg.waves, 1, 2, cfg.perPlayer, cfg.growth)
	local many = 0
	for _, g in groups do
		many += g.count
	end
	assert(beaten == many, `The plan says {many} enemies, {beaten} came`)
	if cfg.kinds[1].reward + cfg.prize > 0 then
		assert(t.coins(p) > coins, "Nobody is paid")
	end
	-- Left alone they reach what they are after.
	if cfg.base.model ~= "" then
		targets.Factors[#targets.Factors + 1] = function(by, who)
			return if who:IsA("Model") and not (by and by:IsA("Player")) then 50 else 0
		end
		t.wait("the fall of the base", 400, function()
			return lost.n == 1
		end)
		assert(S:Left() == 0, "Enemies stay behind after the end")
		if cfg.again > 0 then
			t.wait("a new beginning", cfg.again + cfg.first + 5, function()
				return S:Wave() == 1
			end)
		end
	end
	S:Stop()
	return { wave = began.n, beaten = beaten }
end
