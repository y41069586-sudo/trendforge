return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local first, second = nil, nil
	for _, node in cfg.nodes do
		if #node.needs == 0 then
			first = first or node
		else
			second = second or node
		end
	end
	assert(first, "The tree has no beginning")
	if second then
		S:Points(p, 99)
		assert(not t.ask(p, "learn", { key = second.key }), "A step is left out")
		S:Points(p, -99)
	end
	local missing = first.cost - (p:GetAttribute("SkillPoints") or 0)
	if missing > 0 then
		assert(not t.ask(p, "learn", { key = first.key }), "Learned without points")
		S:Points(p, missing)
	end
	assert(t.ask(p, "learn", { key = first.key }) and S:Has(p, first.key) == 1, "It cannot be learned")
	local effects = t.server("core/effects")
	for stat, f in first.stats do
		if f ~= 1 then
			assert(math.abs(effects:Factor(p, stat, "skills") - f) < 0.001, "Learned and it does nothing")
		end
	end
	t.rich(p, cfg.reset)
	assert(t.ask(p, "unlearn", {}) and S:Has(p, first.key) == 0 and p:GetAttribute("SkillPoints") >= first.cost, "The points do not come back")
	return { nodes = #cfg.nodes }
end
