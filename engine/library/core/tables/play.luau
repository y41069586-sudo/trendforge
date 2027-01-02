return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local began, over, moved = t.hear(S.Began), t.hear(S.Over), t.hear(S.Moved)
	local first = cfg.tables[1]
	for _, who in { p, q } do
		t.rich(who, first.stake + 10)
	end
	t.go(p, first.spot)
	assert(S:Sit(p, first.key) and not S:Sit(p, first.key) and S:Sit(q, first.key), "Nobody can sit down")
	t.wait("the game", cfg.wait + 2, function()
		return began.n == 1
	end)
	t.fits("Card_table")
	-- Out of turn nothing counts, in turn every allowed move does.
	local rounds = 0
	while over.n == 0 do
		local _, _, seat = S:At(p)
		if not seat then
			break
		end
		rounds += 1
		assert(rounds < 400, "The game never ends")
		local now, other = if seat == 1 then p else q, if seat == 1 then q else p
		local spec = t.server("ui/card"):Get(now, "table")
		local done = false
		for _, list in { spec.cells or {}, spec.choices or {} } do
			for _, one in list do
				if not done and not one.off then
					if rounds == 1 then
						assert(not S:Play(other, one.key), "Anybody may move at any time")
					end
					done = S:Play(now, one.key)
				end
			end
		end
		assert(done, "There is no move")
		t.run(0.05)
	end
	assert(over.n == 1 and not S:At(p), "The table is not free again")
	-- Alone one plays against the machine, and getting up ends it.
	local lone = nil
	for _, o in cfg.tables do
		lone = lone or (o.machine and o)
	end
	if lone then
		t.rich(p, lone.stake)
		t.go(p, lone.spot)
		assert(t.ask(p, "card", { id = "table", key = "close" }) == false, "An old card still answers")
		assert(S:Sit(p, lone.key), "The table stays taken")
		t.wait("the machine", cfg.wait + 2, function()
			return began.n == 2
		end)
		local n = moved.n
		t.run(lone.seconds + cfg.thinks + 1)
		assert(moved.n > n or over.n == 2, "Nobody moves when somebody sleeps")
		if over.n == 1 then
			t.ask(p, "card", { id = "table", key = "close" })
			t.run(0.6)
			assert(not S:At(p), "One cannot get up")
		end
	end
	return { rounds = rounds, moves = moved.n }
end
