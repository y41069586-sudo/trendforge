return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local came, served, left = t.hear(S.Came), t.hear(S.Served), t.hear(S.Left)
	local shop = cfg.shops[1]
	local key = shop.key
	local own = shop.own
	S:Owner(key, p)
	S:Open(key, true)
	local function waiting(): any
		return t.wait("a guest that waits", 40, function()
			for _, g in S:Guests(key) do
				if g.state == "waits" then
					return g
				end
			end
			return nil
		end)
	end
	local g = waiting()
	assert(came.n >= 1 and #g.wants >= 1, "A guest without a wish")
	t.run(0.2)
	t.client.settle()
	assert(t.mine.Shown >= 1, "Nobody sees what it wants")
	-- Without it in the bag nothing happens, with it the guest pays and goes.
	t.world.move(p, g.w.at + t.roblox.Vector3.new(0, 3, 3))
	local coins = t.coins(p)
	assert(not S:Serve(p, g) and served.n == 0 and t.coins(p) == coins, "It is happy with nothing")
	t.server("core/save"):Update(p, function(d: any)
		d.items = d.items or {}
		for _, one in g.wants do
			d.items[one.key] = (d.items[one.key] or 0) + one.amount
		end
		return true
	end)
	local n = #g.wants
	local stars = S:Rating(key)
	for _ = 1, n do
		t.world.use(p, g.w.core)
		t.run(0.15)
	end
	assert(served.n == 1 and t.coins(p) > coins, "It gets what it wants and does not pay")
	assert(S:Rating(key) > stars or stars > 4.9, "Good service helps nobody")
	for _, n2 in t.saved(p).items do
		assert(n2 ~= 0, "An empty stack stays in the bag")
	end
	assert(not S:Serve(p, g), "It is served twice")
	-- Its place is free again and it goes away.
	t.run(12)
	assert(not g.w.model.Parent, "It stands there for ever")
	-- Somebody else's shop, and what was brought without a bag.
	local h = waiting()
	if own then
		assert(not S:Serve(q, h, h.wants[1].key), "Everybody serves in my shop")
	end
	assert(not S:Serve(p, h, "nothing of the kind"), "It takes anything")
	assert(S:Serve(p, h, h.wants[1].key), "It does not take what it wants")
	-- Whoever waits too long goes away angry.
	local last = waiting()
	stars = S:Rating(key)
	last.since -= last.patience
	t.run(1)
	assert(left.last[2] == "angry" and S:Rating(key) < stars, "It waits for ever")
	S:Open(key, false)
	t.run(15)
	assert(#S:Guests(key) == 0, "A closed shop is full of guests")
	return { served = served.n }
end
