return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	local k = cfg.kinds[1]
	local pad = S:List()[1].part.Position
	local function build(who: any): boolean
		return t.ask(who, "towerbuild", { pad = 1, kind = k.key })
	end
	t.rich(p, 1e6)
	assert(not build(p) or (t.root(p).Position - pad).Magnitude < 22, "It is built from far away")
	t.go(p, pad + V.new(4, 3, 0))
	local before = t.coins(p)
	assert(build(p) and t.coins(p) == before - k.price, "It is not built or costs something else")
	assert(not build(p), "Two towers on one place")
	t.go(q, pad + V.new(-4, 3, 0))
	assert(not t.ask(q, "towersell", { pad = 1 }) and not t.ask(q, "towerup", { pad = 1 }), "A stranger sells it")
	local walk, targets = t.server("npc/walkers"), t.server("core/targets")
	local w = walk:Add({ model = "Table", at = pad + V.new(k.range * 0.6, 0, 0), health = 1e6, team = "waves", name = "Dummy" })
	local found = {}
	if k.does ~= "earn" then
		t.run(k.pace * 3 + 1)
		local one = 1e6 - targets:Health(w.model)
		assert(one >= k.damage, "It does not shoot")
		if #k.upgrades > 0 then
			assert(t.ask(p, "towerup", { pad = 1 }), "No upgrade")
		end
		walk:Put(w, pad + V.new(k.range * 3 + 60, 0, 0))
		t.run(k.pace + 0.3)
		local left = targets:Health(w.model)
		t.run(k.pace * 2 + 0.5)
		assert(targets:Health(w.model) == left, "It shoots farther than it can")
		found.damage = one
	end
	before = t.coins(p)
	assert(t.ask(p, "towersell", { pad = 1 }) and t.coins(p) >= before, "It cannot be sold")
	assert(build(p), "The place stays taken")
	t.leave(q)
	walk:Remove(w)
	return found
end
