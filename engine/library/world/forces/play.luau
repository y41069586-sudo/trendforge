return function(t: any)
	local p, cfg, V = t.p, t.cfg, t.roblox.Vector3
	local root = t.root(p)
	local seen = 0
	for _, field in cfg.fields do
		t.go(p, field.spot)
		-- Whoever arrives is thrown already, a pad needs a moment until the next.
		t.world.move(p, root.Position + V.new(0, 200, 0))
		t.run(0.6)
		root.AssemblyLinearVelocity = V.zero
		t.go(p, field.spot)
		t.world.move(p, root.Position + V.new(0, field.height, 0))
		t.run(0.1)
		local v = root.AssemblyLinearVelocity
		if field.kind == "jump" then
			assert(v.Y >= field.power * 0.9, "The pad throws nobody: " .. v.Y)
		elseif field.kind == "light" then
			assert(root:FindFirstChildOfClass("VectorForce"), "Nobody is lighter")
		else
			assert(v.Magnitude > 5, field.kind .. " moves nobody")
		end
		seen += 1
		t.go(p, t.spawn.Position)
		t.run(1)
		assert(not root:FindFirstChildOfClass("VectorForce"), "It goes on outside")
	end
	root.AssemblyLinearVelocity = V.zero
	return { fields = seen }
end
