return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local began, over = t.hear(S.Began), t.hear(S.Over)
	local targets, effects = t.server("core/targets"), t.server("core/effects")
	local pad = cfg.places[1]
	for _, who in { p, q } do
		t.rich(who, pad.stake)
	end
	local coins = t.coins(p)
	-- What was paid is listened to: a game may pay its players for other things in the meantime.
	local stakes = 0
	t.server("economy/currency").Paid:Connect(function(who, key, n)
		if who == p and key == "Coins" and n == pad.stake then
			stakes += 1
		end
	end)
	if pad.a ~= "" then
		t.go(p, pad.a)
		t.go(q, pad.b)
		t.wait("the duel", 6, function()
			return began.n == 1
		end)
	else
		assert(S:Begin(pad.key, { p }, { q }), "No duel begins")
	end
	assert(S:In(p) == pad.key and stakes == (if pad.stake > 0 then 1 else 0), "The stake is not paid")
	assert(effects:Factor(p, "speed", "duel") == 0 and not targets:Hostile(p, q), "It begins without getting ready")
	local rounds = 0
	while over.n == 0 and rounds < 12 do
		t.wait("the fight", 25, function()
			return targets:Hostile(p, q)
		end)
		rounds += 1
		targets:Hurt(q, 1e6, { by = p })
		t.run(1)
	end
	t.run(0.5)
	assert(over.n == 1 and over.last[1][1] == p and rounds == pad.best // 2 + 1, "The rounds are counted wrong: " .. rounds)
	assert(t.coins(p) >= coins + pad.stake and not S:In(p) and not p:GetAttribute("Duel"), "The winner goes without the stake")
	t.run(7)
	assert(S:Ask(p, q) and not S:Ask(p, q), "Nobody can be asked")
	assert(t.ask(q, "card", { id = "ask", key = "no" }) and began.n == 1, "A no is not heard")
	return { rounds = rounds }
end
