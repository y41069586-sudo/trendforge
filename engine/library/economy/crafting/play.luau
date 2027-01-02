return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local made = t.hear(S.Made)
	local bag = t.server("player/inventory")
	for _, r in cfg.recipes do
		local n = made.n
		for _, st in cfg.stations do
			if st.key == r.station then
				assert(not t.ask(p, "craft", { key = r.key }), "Made far away from the station")
				t.go(p, st.spot)
			end
		end
		assert(not t.ask(p, "craft", { key = r.key }), r.key .. " is made out of nothing")
		for _, need in r.needs do
			bag:Give(p, need.item, need.amount)
		end
		t.rich(p, r.coins)
		assert(t.ask(p, "craft", { key = r.key }), r.key .. " cannot be made")
		if r.seconds > 0 then
			assert(not t.ask(p, "craftdone", { key = r.key }), "It is ready at once")
			if r.seconds <= 600 then
				t.run(r.seconds + 1)
				assert(t.ask(p, "craftdone", { key = r.key }), "It is never ready")
				assert(not t.ask(p, "craftdone", { key = r.key }), "It is taken twice")
			end
		end
		if r.seconds <= 600 then
			assert(made.n == n + 1, r.key .. " gives nothing")
		end
		assert(not t.ask(p, "craft", { key = r.key }), "One pays once and makes two")
		t.world.move(p, t.root(p).Position + t.roblox.Vector3.new(60, 0, 0))
	end
	return { made = made.n }
end
