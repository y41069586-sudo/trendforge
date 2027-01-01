return function(t: any)
	local S, p, q, V = t.it, t.p, t.q, t.roblox.Vector3
	t.bare()
	local targets = t.server("core/targets")
	targets.Rules[1] = function()
		return true
	end
	t.run(4)
	local home = t.root(p).Position
	local used = t.hear(S.Used)
	local seen: any = {}
	for _, w in t.cfg.powers do
		S:Give(p, w.key)
		t.world.move(p, home)
		t.world.move(q, home + V.new(0, 0, -math.min(10, w.range * 0.6)))
		t.human(q).Health, t.human(p).Health = 100, 50
		t.run(0.1)
		local at, n = t.root(q).Position, used.n
		local data = { key = w.key, x = at.X, y = at.Y, z = at.Z }
		if w.charge > 0 then
			assert(not t.ask(p, "power", data), w.key .. " works without being earned")
			targets:Hurt(q, w.charge + 1, { by = p })
			t.run(6)
			t.world.move(q, at)
		end
		assert(t.ask(p, "power", data), w.key .. " does nothing")
		if w.cooldown > 0.4 then
			assert(not t.ask(p, "power", data), w.key .. " needs no rest")
		end
		t.run(1.2)
		assert(used.n == n + 1, w.key .. " was used more than once")
		if table.find({ "bolt", "strike", "field" }, w.kind) or (w.kind == "blast" and w.radius > 8) then
			assert(t.human(q).Health < 100, w.key .. " hits nobody")
		elseif w.kind == "heal" then
			assert(t.human(p).Health > 50, w.key .. " heals nobody")
		elseif w.kind == "wall" then
			assert(not targets:Clear(home + V.new(0, 1, 0), at + V.new(0, 1, 0)), "The wall stops nothing")
		elseif w.kind == "blink" then
			assert((t.root(p).Position - home).Magnitude > 2, "It stays where it is")
		end
		seen[w.kind] = (seen[w.kind] or 0) + 1
		t.run(w.seconds + w.cost / math.max(0.1, t.cfg.regain))
	end
	S:Take(p)
	assert(not t.ask(p, "power", { key = t.cfg.powers[1].key, x = 0, y = 0, z = 0 }), "A power that was taken away still works")
	return seen
end
