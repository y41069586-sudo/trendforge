return function(t: any)
	local S, p, q, V = t.it, t.p, t.q, t.roblox.Vector3
	t.bare()
	local targets = t.server("core/targets")
	targets.Rules[1] = function()
		return true
	end
	t.go(q, t.root(p).Position + V.new(0, 0, -24))
	t.run(3)
	local auto, slow = nil, nil
	for _, gun in t.cfg.guns do
		S:Give(p, gun.key)
		if gun.speed > 0 then
			slow = slow or gun
		elseif gun.auto then
			auto = auto or gun
		end
	end
	local at = t.root(q).Position
	local function fire(down: boolean, to: any): boolean
		return t.ask(p, "gunfire", { down = down, x = to.X, y = to.Y, z = to.Z })
	end
	assert(not fire(true, at), "One fires without a gun in the hand")
	assert(not t.ask(q, "gunhand", { key = "Nothing" }), "A gun nobody has")
	local found: any = {}
	if auto then
		assert(t.ask(p, "gunhand", { key = auto.key }), "It cannot be taken")
		assert(p.Character:FindFirstChild("Grip") or auto.model == "", "Nothing in the hand")
		local fired, hp = t.hear(S.Fired), t.human(q).Health
		assert(fire(true, at), "No shot")
		for _ = 1, 4 do
			t.run(0.1)
			fire(true, at)
		end
		local most = math.ceil(1.6 * auto.rate) + 1
		assert(fired.n >= 2 and fired.n <= most, `Wrong number of shots: {fired.n} of {most}`)
		assert(t.human(q).Health < hp, "All shots miss")
		t.run(1)
		local n = fired.n
		t.run(0.5)
		assert(fired.n == n, "It fires on although nobody holds the trigger")
		fire(false, at)
		found.shots = n
	end
	if slow then
		t.human(q).Health = 100
		t.ask(p, "gunhand", { key = slow.key })
		at = t.root(q).Position
		local hp = t.human(q).Health
		fire(true, at)
		fire(false, at)
		t.run(0.01)
		t.run(60 / slow.speed + 0.6)
		assert(t.human(q).Health < hp or not targets:Alive(q), "The slow shot never arrives")
	end
	t.die(p)
	assert(S:Has(p, t.cfg.guns[1].key) or not t.cfg.guns[1].start, "A new body has no gun")
	S:Take(p)
	t.run(0.1)
	return found
end
