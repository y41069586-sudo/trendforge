return function(t: any)
	local S, p, q = t.it, t.p, t.q
	t.bare()
	-- Duels, roles and bases have their own word about who may hurt whom. Here it is this block alone.
	local others = table.clone(S.Rules)
	table.clear(S.Rules)
	local fell, hurt = t.hear(S.Fell), t.hear(S.Hurted)
	local V = t.roblox.Vector3
	t.go(p, "Ring")
	t.go(q, t.root(p).Position + V.new(0, 0, -6))
	t.run(t.cfg.protect + 0.2)
	local free = S:Hostile(p, q)
	assert(free == (t.cfg.players ~= "none"), "Players do not follow the rule of the game")
	S.Rules[1] = function(a, b)
		return if a == p and b == q then true else nil
	end
	local who, at = S:Ray(t.root(p).Position, V.new(0, 0, -1), 60, p)
	assert(who == q and math.abs((at - t.root(q).Position).Magnitude - 2.4) < 0.5, "A shot misses who stands in front")
	local took = S:Hurt(q, 30, { by = p, effect = "burn", seconds = 2 })
	assert(took == 30 and t.human(q).Health == 70, "Hurting takes the wrong amount")
	t.run(1.3)
	assert(t.human(q).Health < 70, "The effect does nothing")
	assert(S:Hurt(q, 500, { by = p }) == 500, "A shield nobody has")
	t.run(0.1)
	assert( fell.n == 1 and fell.last[2] == p, `Nobody is told who fell: {fell.n}`)
	t.run(6)
	assert(S:Alive(q), "Nobody comes back")
	S.Rules[1] = nil
	-- A thing with health, a friend does not break it, a wall keeps a blast off.
	local box = t.server("core/kit"):Make("Table", t.root(p).CFrame * t.roblox.CFrame.new(0, 0, -8), 1, true)
	S:Add(box, { health = 50, team = "wild" })
	assert(#S:Near(t.root(p).Position, 20, p) >= 1, "The thing is not found")
	S:Team(box, "players")
	assert(not S:Hostile(p, box), "One hurts the own things")
	S:Team(box, "wild")
	assert(S:Blast(box:GetBoundingBox().Position, 6, 20, { by = p }) == 1, "The blast hits nothing")
	assert(S:Heal(box, 5) and box:GetAttribute("Health") < 50, "It is not repaired")
	local _, gone = S:Hurt(box, 90, { by = p, kind = "test" })
	assert(gone and not S:Alive(box) and S:Hurt(box, 5, { by = p }) == 0, "A broken thing breaks again")
	S:Restore(box)
	assert(S:Alive(box), "It does not stand up")
	-- Falling after a hit is the work of who hit last.
	S.Rules[1] = function()
		return true
	end
	S:Hurt(q, 5, { by = p })
	t.die(q)
	assert(fell.last[1] == q and fell.last[2] == p and fell.last[3] == "world", "Running into death cheats the winner")
	table.clear(S.Rules)
	for key, rule in others do
		S.Rules[key] = rule
	end
	return { hurt = hurt.n, fell = fell.n }
end
