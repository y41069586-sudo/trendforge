return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.wait("a profile", 10, function()
		return t.saved(p)
	end)
	local found, went = t.hear(S.Discovered), t.hear(S.Travelled)
	t.go(p, t.spawn.Position)
	t.run(1)
	t.client.settle()
	assert(t.mine.Drawn > 5, "Nothing of the map is drawn")
	local function mark(key: string): any
		for _, m in t.mine.Marks or {} do
			if m.key == key then
				return m
			end
		end
		return nil
	end
	if cfg.small then
		t.fits("SmallMap")
	end
	if cfg.compass then
		t.fits("Compass")
	end
	for _, one in cfg.marks do
		local at = t.server("core/kit"):Spot(one.spot).Position
		if one.hidden then
			if not S:Found(p, one.key) then
				assert(not mark(one.key), "It tells where the hidden things are")
				assert(not t.ask(p, "map", { key = one.key }), "One travels to what nobody found")
				t.go(p, at)
				t.run(1.2)
				assert(found.n >= 1 and S:Found(p, one.key), "Being there does not find it")
			end
		end
		t.run(0.6)
		t.client.settle()
		assert(mark(one.key) and math.abs(mark(one.key).x - at.X) < 1, "A mark is missing or elsewhere")
		t.go(p, t.spawn.Position)
		local n = went.n
		local ok = t.ask(p, "map", { key = one.key })
		assert(ok == one.travel and went.n == n + (if one.travel then 1 else 0), "Travelling is allowed where it is not, or the other way round")
		if one.travel then
			assert(((t.root(p).Position - at) * V.new(1, 0, 1)).Magnitude < 4, "The journey ends elsewhere")
		end
	end
	-- A mark that moves, one of its own, and both gone again.
	local part = t.server("core/kit"):Part("Mover", V.new(1, 1, 1), t.spawn, t.roblox.Color3.new(1, 0, 0))
	S:Mark("mover", { at = part, text = "Mover" })
	S:Mark("own", { at = V.new(5, 0, 5), text = "Other" }, t.q)
	t.run(1)
	assert(mark("mover") and not mark("own"), "Everybody sees what is for one player only")
	part.Position = t.spawn.Position + V.new(30, 0, 0)
	t.run(1.3)
	assert(math.abs(mark("mover").x - part.Position.X) < 0.1, "The mark stays behind")
	S:Mark("mover", nil)
	S:Mark("own", nil)
	t.run(1)
	assert(not mark("mover"), "The mark stays for ever")
	if cfg.big then
		t.mine.window:Open()
		t.run(0.3)
		t.client.settle()
		t.fits("BigMap")
	end
	S:Show(p, false)
	t.run(0.2)
	assert(not p:FindFirstChild("PlayerGui"):FindFirstChild("MapView").Enabled, "It cannot be hidden")
	S:Show(p, true)
	return { drawn = t.mine.Drawn }
end
