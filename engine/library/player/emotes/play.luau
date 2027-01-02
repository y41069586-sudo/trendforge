return function(t: any)
	local S, p, q, V = t.it, t.p, t.q, t.roblox.Vector3
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local together = t.hear(S.Together)
	t.world.move(q, t.root(p).Position + V.new(4, 0, 0))
	local done = 0
	for _, e in t.cfg.emotes do
		if e.price > 0 then
			assert(not t.ask(p, "emote", { key = e.key }), "It is danced without being bought")
			t.rich(p, e.price)
			assert(t.ask(p, "emotebuy", { key = e.key }), "It cannot be bought")
		end
		assert(t.ask(p, "emote", { key = e.key }), e.key .. " is not danced")
		t.run(0.5)
		assert(p:GetAttribute("Motion") and p:GetAttribute("Emote") == e.key, "Nobody sees it")
		done += 1
	end
	t.run(0.5)
	assert(t.ask(q, "emotejoin", {}) and together.n == 1 and q:GetAttribute("Motion") == p:GetAttribute("Motion"), "Nobody can join in")
	t.world.move(p, t.root(p).Position + V.new(5, 0, 0))
	t.run(0.5)
	assert(not p:GetAttribute("Motion"), "One walks and still dances")
	return { emotes = done }
end
