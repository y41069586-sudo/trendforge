return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local dug = t.hear(S.Dug)
	local one = cfg.fields[1]
	local ground = t.world.workspace:FindFirstChild("Ground1")
	local n = #ground:GetChildren()
	assert(n == one.wide * one.long, "Only the top is there at first: " .. n)
	local cell = ground:GetChildren()[1]
	local at = cell.Position
	local data = { x = at.X, y = at.Y, z = at.Z }
	t.go(p, V.new(at.X + 400, at.Y, at.Z))
	assert(not t.ask(p, "dig", data), "It digs from far away")
	t.world.move(p, at + V.new(0, cfg.cell / 2 + 3, 0))
	local hard = 1
	for _ = 1, 400 do
		if dug.n > 0 then
			break
		end
		t.run(cfg.picks[1].rest)
		assert(t.ask(p, "dig", data), "The pick does nothing")
		hard += 1
	end
	assert(dug.n == 1 and not cell.Parent, "The ground never gives way")
	assert(#ground:GetChildren() > n - 1, "There is nothing under it")
	if cfg.picks[2] then
		t.rich(p, cfg.picks[2].price)
		assert(t.ask(p, "pick", {}) and S:Pick(p).power > cfg.picks[1].power, "A better pick cannot be bought")
	end
	S:Reset(1)
	assert(#ground:GetChildren() == n, "The ground does not come back")
	return { strokes = hard }
end
