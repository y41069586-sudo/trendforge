return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local from, coins = t.root(p).Position, t.coins(p)
	local all = S:Show({ { who = q, name = "Q", value = 3 }, { who = p, name = "P", value = 8 } }, { title = "Round over" })
	t.run(0.3)
	assert(all[1].who == p and all[2].place == 2, "The order is wrong")
	assert(t.client.gui:FindFirstChild("Panels"):FindFirstChild("Card_results"), "Nobody sees who won")
	if cfg.podium ~= "" then
		assert((t.root(p).Position - from).Magnitude > 5 and t.root(p).Position.Y > t.root(q).Position.Y, "The winner does not stand on top")
	end
	if cfg.prizes[1] and cfg.prizes[1].gives[1].kind == "coins" then
		assert(t.coins(p) > coins, "The winner gets nothing")
	end
	t.run(cfg.seconds + 0.5)
	assert((t.root(p).Position - from).Magnitude < 1 and not t.root(p).Anchored, "Nobody comes down again")
	return true
end
