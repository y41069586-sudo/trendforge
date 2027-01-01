return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	if S:Phase() == "Running" then
		S:Win("")
	end
	local began, over, caught, turned = t.hear(S.Began), t.hear(S.Over), t.hear(S.Caught), t.hear(S.Turned)
	t.run(0.2)
	local r3 = t.join()
	t.run(1)
	S:Begin()
	t.wait("a round", cfg.pause + 10, function()
		return S:Phase() == "Running"
	end)
	local hunter, other = nil, nil
	for _, who in { p, q, r3 } do
		local key, role = S:Role(who)
		assert(key, "Somebody has no role")
		if role.secret then
			assert(who:GetAttribute("Role") == nil, "Everybody can read who it is")
		end
		if role.touch ~= "none" or role.weapon ~= "" then
			hunter = hunter or who
		end
	end
	assert(hunter, "Nobody is dangerous")
	local _, mine = S:Role(hunter)
	for _, who in { p, q, r3 } do
		local _, role = S:Role(who)
		if role.side ~= mine.side then
			other = other or who
		end
	end
	assert(other, "All are on one side")
	t.run(0.5)
	local targets = t.server("core/targets")
	if cfg.head > 0 then
		assert(not targets:Hostile(hunter, other), "It begins without a head start")
		t.run(cfg.head + 0.2)
	end
	assert(targets:Hostile(hunter, other), "The sides cannot hurt each other")
	if mine.touch ~= "none" then
		t.world.move(other, t.root(hunter).Position + V.new(2, 0, 0))
		t.run(0.4)
		assert(caught.n + turned.n >= 1, "Touching does nothing")
	else
		t.run(0.5)
		targets:Hurt(other, 100000, { by = hunter })
		t.run(0.4)
		assert(caught.n + turned.n >= 1, "Falling does nothing")
	end
	if over.n == 0 then
		S:Win(mine.side)
	end
	t.run(0.2)
	assert(over.n == 1 and not S:Role(hunter) and hunter:GetAttribute("Role") == nil, "The round does not end")
	t.leave(r3)
	return { began = began.n, caught = caught.n, turned = turned.n }
end
