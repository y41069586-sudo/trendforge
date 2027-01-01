return function(t: any)
	local S, p, q = t.it, t.p, t.q
	t.bare()
	local targets = t.server("core/targets")
	targets.Rules[1] = function()
		return true
	end
	t.run(3)
	local w = t.cfg.weapons[1]
	S:Give(p, w.key)
	S:Give(q, w.key)
	local look = t.root(p).CFrame.LookVector
	-- Somebody so close may be the end of a round of tag in the same game, which
	-- puts everybody back to the lobby: then they stand up once more.
	for _ = 1, 3 do
		look = t.root(p).CFrame.LookVector
		t.world.move(q, t.root(p).Position + look * 3)
		t.root(q).CFrame = t.roblox.CFrame.lookAt(t.root(q).Position, t.root(p).Position)
		t.run(0.2)
		if (t.root(q).Position - t.root(p).Position - look * 3).Magnitude < 0.5 then
			break
		end
	end
	assert(not t.ask(p, "bladeswing", {}), "One hits without a weapon")
	assert(t.ask(p, "blade", { key = w.key }) and t.ask(q, "blade", { key = w.key }), "It cannot be taken")
	local swung = t.hear(S.Swung)
	assert(t.ask(p, "bladeswing", {}), "No blow")
	assert(not t.ask(p, "bladeswing", {}) or w.pace < 0.15, "Faster than the arm")
	t.run(w.pace + w.windup)
	assert(swung.n == 1 and t.human(q).Health < 100, "The blow misses who stands in front")
	if t.cfg.guard then
		t.human(q).Health = 100
		local parried = t.hear(S.Parried)
		t.ask(q, "bladeguard", { on = true })
		t.run(t.cfg.parry + 0.2)
		t.ask(p, "bladeswing", {})
		t.run(w.windup + 0.2)
		local took = 100 - t.human(q).Health
		assert(took > 0 and took < w.damage, "Blocking does not help: " .. took)
		t.ask(q, "bladeguard", { on = false })
		t.run(w.pace + 1)
		t.human(q).Health = 100
		t.ask(p, "bladeswing", {})
		if w.windup >= 0.1 and t.cfg.parry >= 0.15 then
			t.ask(q, "bladeguard", { on = true }, true)
			t.run(w.windup + 0.1)
			assert(parried.n == 1 and t.human(q).Health == 100, "No parry in the first moment")
			assert(t.server("core/effects"):Has(p, "stun"), "A parry costs the attacker nothing")
		end
	end
	return { swung = swung.n }
end
