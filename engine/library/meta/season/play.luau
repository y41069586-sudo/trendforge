return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local reached = t.hear(S.Reached)
	assert(not t.ask(p, "seasontake", { level = 1, paid = false }), "A prize before the level")
	local one = cfg.points[1]
	t.server("economy/rewards"):Count(p, one.stat, math.ceil(cfg.per / one.points))
	t.run(2.5)
	assert(S:Level(p) >= 1 and reached.n == 1, "Playing brings no points")
	local free = cfg.levels[1].free
	if free.amount > 0 then
		local coins = t.coins(p)
		assert(t.ask(p, "seasontake", { level = 1, paid = false }), "The prize cannot be taken")
		assert(free.kind ~= "coins" or t.coins(p) == coins + free.amount, "The prize is not there")
		assert(not t.ask(p, "seasontake", { level = 1, paid = false }), "It is taken twice")
	end
	assert(not t.ask(p, "seasontake", { level = 1, paid = true }), "The paid row is open to everybody")
	return { level = S:Level(p) }
end
