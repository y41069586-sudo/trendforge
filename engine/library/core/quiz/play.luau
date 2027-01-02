return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local asked, over, answered = t.hear(S.Asked), t.hear(S.Over), t.hear(S.Answered)
	t.wait("a fresh show", 400, function()
		return S:Phase() ~= "Asking" and S:Phase() ~= "Reveal" and S:Begin()
	end)
	local card = t.server("ui/card")
	local rules = S.rules
	for _ = 1, cfg.rounds do
		t.wait("a question", 30, function()
			return S:Phase() == "Asking" and card:Get(p, "quiz")
		end)
		t.run(0.1)
		local spec = card:Get(p, "quiz")
		local n = asked.n
		local good, bad = nil, nil
		for _, one in spec.choices or {} do
			bad = one.key
		end
		-- The test knows the answers, a device never gets them marked.
		for _, one in cfg.questions do
			if one.ask == spec.title then
				good = one.right[1]
			end
		end
		if not good then
			local a, sign, b = string.match(spec.title, "(%d+) (%S) (%d+)")
			good = tostring(if sign == "+" then tonumber(a) + tonumber(b) elseif sign == "-" then tonumber(a) - tonumber(b) else tonumber(a) * tonumber(b))
		end
		assert(rules.right({ kind = "choose", right = { good } }, good), "No right answer")
		assert(t.ask(p, "card", { id = "quiz", key = good }), "The right answer does not count: " .. spec.title)
		assert(not t.ask(p, "card", { id = "quiz", key = good }), "It counts twice")
		t.fits("Card_quiz")
		if spec.choices then
			t.ask(q, "card", { id = "quiz", key = if bad == good then spec.choices[1].key else bad })
		end
		t.wait("the solution", cfg.seconds + 2, function()
			return asked.n > n
		end)
	end
	t.wait("the end", 20, function()
		return over.n == 1
	end)
	assert(over.last[1][1].who == p and over.last[1][1].value > 0, "Who knew everything does not win")
	if cfg.gates[1] and cfg.gates[1].ask ~= "" then
		local wall = t.world.workspace:FindFirstChild("Gate_" .. cfg.gates[1].key, true)
		t.go(p, cfg.gates[1].spot)
		assert(t.world.use(p, wall), "The gate does not ask")
		t.run(0.2)
		assert(t.ask(p, "card", { id = "question", key = string.split(cfg.gates[1].right, "|")[1] }) and not wall.CanCollide, "The gate stays shut")
	end
	return { answered = answered.n }
end
