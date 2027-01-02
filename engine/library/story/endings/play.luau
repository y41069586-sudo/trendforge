return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	local card, prizes = t.server("ui/card"), t.server("economy/prizes")
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local ended, chose, given = t.hear(S.Ended), t.hear(S.Chose), t.hear(prizes.Given)
	S:Reset({ p, q })
	-- A decision at its place counts once and adds its fact.
	for _, one in cfg.choices do
		S:Reset(p)
		local option = one.options[1]
		local before = S:Fact(p, option.fact)
		if one.spot ~= "" and not one.together then
			local at = t.server("core/kit"):Spot(one.spot).Position
			t.go(p, at)
			for _, part in t.world.workspace.Props:GetChildren() do
				if part.Name == "Decision" and (part.Position - at).Magnitude < 4 then
					t.world.use(p, part)
				end
			end
		else
			S:Ask(p, one.key)
		end
		t.run(0.2)
		t.client.settle()
		t.fits("Card_choice")
		local n = chose.n
		t.client.click(option.text)
		t.run(0.3)
		assert(chose.n == n + 1, "A decision does not count")
		assert(option.fact == "" or S:Fact(p, option.fact) == before + option.amount, "It adds nothing")
		assert(one.again or not S:Ask(p, one.key), "One decides twice")
		-- Two have to agree, or the time runs out.
		S:Reset({ p, q })
		if #one.options > 1 then
			assert(S:Ask({ p, q }, one.key), "Nobody is asked")
			local id
			for k = 1, 200 do
				id = if card:Get(q, "choice" .. k) then "choice" .. k else id
			end
			n = chose.n
			assert(t.ask(q, "card", { id = id, key = "2" }) and chose.n == n, "One decides for both")
			t.run(one.seconds + 0.5)
			assert(chose.n == n + 2 and not card:Get(p, id), "A vote never ends")
		end
	end
	-- Every ending can be reached by what was done, pays once and is kept.
	for _, one in cfg.endings do
		S:Reset(p)
		for _, c in one.when do
			S:Set(p, c.fact, math.max(c.least, math.min(c.most, 0)))
		end
		assert(S:Which(p) == one.key, `Nobody gets to {one.key}, another one comes before it`)
		local n = given.n
		assert(S:Finish(p) == one.key, "It ends in another way")
		t.run((S.long[one.scene] or 0) + 0.3)
		t.client.settle()
		assert(card:Get(p, "ending").title == one.title, "Nobody reads how it ended")
		t.fits("Card_ending")
		assert(#one.gives == 0 or given.n == n + 1, "It gives nothing")
		t.client.click(cfg.go)
		t.run(0.2)
		assert(not card:Get(p, "ending"), "The card stays")
		n = given.n
		S:Finish(p, one.key)
		assert(given.n == n, "It pays twice")
		t.run((S.long[one.scene] or 0) + 0.2)
		assert(t.saved(p).endings.found[one.key], "It is not kept")
	end
	return { endings = ended.n }
end
