return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local kind, best = nil, cfg.rarities[#cfg.rarities]
	for _, k in cfg.kinds do
		if not kind and (k.stats.health ~= 1 or k.stats.damage ~= 1 or k.stats.speed ~= 1) then
			kind = k
		end
	end
	assert(kind, "No piece does anything")
	for id in S:List(p).list do
		S:Sell(p, id)
	end
	local id = S:Give(p, kind.key, best.key)
	t.run(0.3)
	local stat = if kind.stats.health ~= 1 then "health" elseif kind.stats.damage ~= 1 then "damage" else "speed"
	local effects = t.server("core/effects")
	local worn = effects:Factor(p, stat, "gear")
	assert(math.abs(worn - 1) > 0.001, "It is worn and does nothing")
	if stat == "health" then
		assert(math.abs(t.human(p).MaxHealth - 100 * effects:Factor(p, "health")) < 0.5, `More health is only a number: {t.human(p).MaxHealth} instead of {100 * effects:Factor(p, "health")}`)
	end
	assert(t.ask(p, "gearon", { id = id }) and effects:Factor(p, stat, "gear") == 1, "Taken off and it still works")
	assert(not t.ask(t.q, "gearon", { id = "g99" }), "A piece nobody has")
	t.ask(p, "gearon", { id = id })
	t.rich(p, S.rules.price(cfg, best, 1))
	local coins = t.coins(p)
	assert(t.ask(p, "gearup", { id = id }) and t.coins(p) == coins - S.rules.price(cfg, best, 1), "It cannot be improved")
	assert(math.abs(effects:Factor(p, stat, "gear") - 1) > math.abs(worn - 1), "Improved and no better")
	t.die(p)
	assert(math.abs(effects:Factor(p, stat, "gear") - 1) > 0.001, "A new body lost it")
	assert(t.ask(p, "gearsell", { id = id }) and not t.ask(p, "gearsell", { id = id }), "It is sold twice")
	assert(effects:Factor(p, stat, "gear") == 1, "Sold and it still works")
	for _ = 1, cfg.bag + 3 do
		S:Give(p, kind.key)
	end
	local n = 0
	for _ in S:List(p).list do
		n += 1
	end
	assert(n == cfg.bag, "The bag has no end")
	return { stat = stat, worn = worn }
end
