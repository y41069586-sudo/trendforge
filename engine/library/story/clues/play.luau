return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	local card = t.server("ui/card")
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	S:Reset()
	t.run(0.3)
	local found, solved, wrong, all = t.hear(S.Found), t.hear(S.Solved), t.hear(S.Wrong), t.hear(S.All)
	local function thing(key: string): any
		for _, one in t.world.workspace.Props:GetChildren() do
			if one:GetAttribute("Clue") == key then
				return one
			end
		end
		return nil
	end
	-- Without clues nobody can solve anything.
	for _, case in cfg.cases do
		assert((case.need == 0 and case.needs == "") or not S:Open(p, case.key), "One solves it without knowing anything")
	end
	for _, one in cfg.clues do
		local at = thing(one.key)
		if not at then
			S:Find(p, one.key)
			continue
		end
		local part = if at:IsA("BasePart") then at else at.PrimaryPart
		t.world.move(p, part.Position + V.new(0, 3, 2))
		t.run(0.4)
		t.client.settle()
		if one.hidden then
			t.world.use(p, part)
			assert(not S:Has(p, one.key) and t.mine.Shown == 0, "One finds what is hidden without the scanner")
			S:Scan(p, true)
			local beeps = t.mine.Beeps
			t.run(1)
			assert(t.mine.Shown >= 1 and t.mine.Beeps > beeps, "The scanner shows nothing")
		end
		t.world.use(p, part)
		t.run(0.3)
		t.client.settle()
		assert(S:Has(p, one.key) and card:Get(p, "clue").about == one.text, "Nobody reads it")
		t.fits("Card_clue")
		t.client.click(cfg.close)
		t.run(0.3)
		assert(not card:Get(p, "clue"), "The card stays")
		assert(S:Has(q, one.key) == cfg.shared, "The others know it, or do not, against the settings")
		local n = found.n
		S:Find(p, one.key)
		assert(found.n == n, "It is found twice")
		S:Scan(p, false)
	end
	assert(all.n == 1, "Nobody hears that all are found")
	if cfg.scanner then
		assert(t.ask(p, "scan", { on = true }) and p:GetAttribute("Scanning"), "The scanner has no button")
		t.ask(p, "scan", { on = false })
	end
	for _, case in cfg.cases do
		if case.spot ~= "" then
			local at = t.server("core/kit"):Spot(case.spot).Position
			t.go(p, at)
			for _, part in t.world.workspace.Props:GetChildren() do
				if part.Name == "Case" and (part.Position - at).Magnitude < 4 then
					t.world.use(p, part)
				end
			end
		else
			S:Open(p, case.key)
		end
		t.run(0.3)
		t.client.settle()
		assert(card:Get(p, "case"), "Nobody is asked")
		t.fits("Card_case")
		local good, bad = case.answer, "surely not this"
		for i, text in case.options do
			if S.rules.same(text, case.answer) then
				good = tostring(i)
			else
				bad = tostring(i)
			end
		end
		t.ask(p, "card", { id = "case", key = bad })
		assert(wrong.n >= 1 and solved.n == 0, "A wrong answer counts")
		if case.wait > 0 then
			assert(not S:Open(p, case.key), "One may guess on at once")
			t.run(case.wait + 0.1)
		end
		S:Open(p, case.key)
		assert(t.ask(p, "card", { id = "case", key = good }), "The right answer does not count")
		assert(not S:Open(p, case.key), "One solves it twice")
	end
	assert(solved.n >= #cfg.cases, "Nobody hears of it")
	return { clues = found.n, solved = solved.n }
end
