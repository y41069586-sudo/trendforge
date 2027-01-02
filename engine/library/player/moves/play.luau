return function(t: any)
	local S, p, V = t.it, t.p, t.roblox.Vector3
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local used, done = t.hear(S.Used), 0
	local Enum = t.roblox.Enum
	for _, m in t.cfg.moves do
		if not S:Has(p, m.key) then
			local at = t.root(p).Position
			assert(not t.ask(p, "move", { key = m.key, x = at.X, y = at.Y, z = at.Z }), m.key .. " works without being learned")
			if m.price > 0 and not m.found and m.level <= 1 then
				t.rich(p, m.price)
				assert(t.ask(p, "movebuy", { key = m.key }), m.key .. " cannot be learned")
			else
				S:Give(p, m.key)
			end
		end
		t.run(0.5)
		local n, root, human = used.n, t.root(p), t.human(p)
		if m.kind == "double" or m.kind == "slam" then
			human.FloorMaterial = Enum.Material.Air
		else
			human.FloorMaterial = Enum.Material.Grass
		end
		if m.kind ~= "glide" and m.kind ~= "wall" then
			assert(t.mine:Try(m.key, root.Position + V.new(0, 10, -20)), m.key .. " cannot be done")
			t.run(0.05)
			assert(root.AssemblyLinearVelocity.Magnitude > 5, m.key .. " moves nobody")
			t.run(0.2)
			assert(used.n == n + 1, "The server hears nothing of " .. m.key)
			if m.cooldown > 0.5 then
				local at = root.Position
				assert(not t.ask(p, "move", { key = m.key, x = at.X, y = at.Y, z = at.Z }), m.key .. " needs no rest")
			end
			human.FloorMaterial = Enum.Material.Grass
			for _ = 1, 40 do
				t.run(0.1)
			end
		end
		root.AssemblyLinearVelocity = V.zero
		done += 1
	end
	return { moves = done }
end
