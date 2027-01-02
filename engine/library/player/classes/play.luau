return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local effects = t.server("core/effects")
	local played = t.hear(S.Played)
	local seen = 0
	for _, class in cfg.classes do
		if class.level > 1 then
			continue
		end
		if class.price > 0 then
			assert(not t.ask(p, "classpick", { key = class.key }), class.key .. " is free although it costs")
			t.rich(p, class.price)
			assert(t.ask(p, "classbuy", { key = class.key }), class.key .. " cannot be bought")
		else
			assert(t.ask(p, "classpick", { key = class.key }), class.key .. " cannot be taken")
		end
		if S:Of(p) ~= class.key then
			t.die(p)
		end
		t.run(0.3)
		assert(S:Of(p) == class.key, class.key .. " is never played")
		for stat, f in class.stats do
			assert(math.abs(effects:Factor(p, stat, "class") - f) < 0.001, `{class.key} changes nothing at {stat}`)
		end
		for _, give in class.gives do
			local id = ({ blade = "combat/melee", gun = "combat/guns", power = "combat/powers" })[give.kind]
			if id and t.server(id) then
				assert(t.server(id):Has(p, give.key), `{class.key} has no {give.key}`)
			end
		end
		if class.most > 0 then
			for _ = 1, class.most do
				S:Pick(p, class.key)
			end
			if class.most == 1 and class.price == 0 then
				assert(not t.ask(q, "classpick", { key = class.key }), "Too many of a rare class")
			end
		end
		seen += 1
	end
	t.die(p)
	assert(S:Of(p) ~= nil, "A new body forgot its class")
	return { classes = seen, played = played.n }
end
