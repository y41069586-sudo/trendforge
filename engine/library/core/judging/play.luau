return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local rated, over, shown = t.hear(S.Rated), t.hear(S.Over), t.hear(S.Shown)
	if S:Phase() ~= "Making" then
		t.wait("the next round", cfg.pause + 10, function()
			return S:Phase() == "Making" or S:Begin()
		end)
	end
	local _, _, theme = S:Phase()
	assert(table.find(cfg.themes, theme), "There is no theme")
	S:Present()
	for _ = 1, 2 do
		t.run(0.2)
		local phase = S:Phase()
		assert(phase == "Showing", "Nobody is on the stage")
		local n, star = shown.n, shown.last[1]
		local judge = if star == p then q else p
		assert(not t.ask(star, "card", { id = "stars", key = "5" }), "Somebody rates themselves")
		assert(t.ask(judge, "card", { id = "stars", key = tostring(if star == p then cfg.stars else 2) }), "A star is not counted")
		assert(not t.ask(judge, "card", { id = "stars", key = "1" }), "Somebody votes twice")
		t.wait("the next one", cfg.show + 1, function()
			return shown.n > n or over.n > 0
		end)
	end
	assert(over.n == 1 and over.last[1][1].who == p and rated.n == 2, "The best does not win")
	return { rated = rated.n }
end
