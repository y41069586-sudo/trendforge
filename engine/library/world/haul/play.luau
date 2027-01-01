return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local effects = t.server("core/effects")
	local taken, brought = t.hear(S.Taken), t.hear(S.Delivered)
	local done = 0
	for _, kind in cfg.things do
		local goal = nil
		for _, g in cfg.goals do
			if g.takes == "" or string.find(g.takes, kind.key, 1, true) then
				goal = goal or g
			end
		end
		local at = t.root(p).CFrame * t.roblox.CFrame.new(0, -2, -4)
		local model = S:Add(kind.key, at)
		assert(t.world.use(p, model.PrimaryPart) and S:Holds(p) == kind.key, kind.key .. " cannot be lifted")
		local alone = effects:Factor(p, "speed", "haul")
		assert(kind.weight == 0 or alone < 1, "Heavy things weigh nothing")
		if kind.hands > 1 then
			t.world.move(q, t.root(p).Position + V.new(2, 0, 0))
			assert(S:Take(q, model) and effects:Factor(p, "speed", "haul") > alone, "Helping does not help")
			assert(t.ask(q, "letgo", { throw = false }), "The helper cannot let go")
		else
			assert(not S:Take(q, model), "Two carry what is for one")
		end
		if kind.throw > 0 then
			assert(t.ask(p, "letgo", { throw = true }) and model.PrimaryPart.AssemblyLinearVelocity.Magnitude > 3, "It cannot be thrown")
			model.PrimaryPart.AssemblyLinearVelocity = V.zero
			model:PivotTo(t.root(p).CFrame * t.roblox.CFrame.new(0, -2, -4))
			assert(S:Take(p, model), "It cannot be taken again")
		end
		if goal then
			local n = brought.n
			t.go(p, goal.spot)
			model:PivotTo(t.root(p).CFrame)
			t.run(0.5)
			assert(brought.n == n + 1 and not S:Holds(p), "Nobody takes it: " .. goal.key)
			done += 1
		end
		S:Drop(p)
		t.go(p, t.spawn.Position)
	end
	if cfg.people then
		t.world.move(q, t.root(p).Position + V.new(3, 0, 0))
		assert(t.ask(p, "lift", { who = q.UserId }) and q:GetAttribute("Carried"), "Nobody can be lifted")
		assert(t.ask(q, "wriggle", {}) and not q:GetAttribute("Carried") and not S:Holds(p), "Nobody comes free")
	end
	return { taken = taken.n, brought = done }
end
