return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local rolled = t.hear(S.Rolled)
	for i, c in cfg.chests do
		assert(not t.ask(p, "chestopen", { chest = i }) or (t.root(p).Position - t.world.system("core/kit"):Spot(c.spot).Position).Magnitude < 20, "It opens from far away")
		t.go(p, c.spot)
		if c.item ~= "" then
			assert(not t.ask(p, "chestopen", { chest = i }), "It opens without the key")
			t.server("player/inventory"):Give(p, c.item, 1)
		end
		if c.price > 0 then
			t.rich(p, c.price - t.coins(p) - 1)
			if t.coins(p) < c.price then
				assert(not t.ask(p, "chestopen", { chest = i }), "It opens without coins")
			end
			t.rich(p, c.price)
		end
		local n, coins = rolled.n, t.coins(p)
		assert(t.ask(p, "chestopen", { chest = i }) and rolled.n == n + 1, "It stays shut")
		if c.price > 0 then
			local won = 0
			for _, prize in rolled.last[3] do
				won += if prize.kind == "coins" then prize.amount else 0
			end
			assert(t.coins(p) == coins - c.price + won, "It costs something else than it says")
		end
		if c.every > 0 then
			assert(not t.ask(p, "chestopen", { chest = i }), "It opens again at once")
		end
	end
	for _, tab in cfg.tables do
		if tab.sure > 0 and tab.sure <= 100 then
			local rare = false
			for _ = 1, math.ceil(tab.sure / tab.rolls) + 1 do
				S:Roll(p, tab.key, "")
				rare = rare or rolled.last[4]
			end
			assert(rare, "The promised rare one never came")
		end
	end
	return { opened = rolled.n }
end
