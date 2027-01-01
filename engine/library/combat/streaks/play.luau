return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.bare()
	local targets = t.server("core/targets")
	targets.Rules[1] = function()
		return true
	end
	local helper = t.join()
	t.run(4)
	local reached, coins, help = t.hear(S.Reached), t.coins(p), t.coins(helper)
	targets:Hurt(q, 10, { by = helper })
	for i = 1, 3 do
		targets:Hurt(q, 999, { by = p })
		t.run(6)
		assert(S:Streak(p) == i, "The row is not counted")
	end
	assert(p:GetAttribute("KOs") == 3 and q:GetAttribute("Falls") == 3, "The numbers are wrong")
	assert(helper:GetAttribute("Helps") == 1 and t.coins(helper) >= help + math.floor(cfg.pay * cfg.help), "Helping is worth nothing")
	assert(t.coins(p) >= coins + cfg.pay * 3, "Nobody is paid")
	local first = cfg.names[1]
	if first and first.at <= 3 then
		assert(reached.n >= 1 and string.find(p:GetAttribute("Titles") or "", first.text, 1, true), "The row has no name")
	end
	local before = t.coins(q)
	targets:Hurt(p, 999, { by = q })
	t.run(0.2)
	if cfg.feed then
		assert(t.client.gui:FindFirstChild("Feed").Lines:FindFirstChild("Row"), "Nobody reads who won")
	end
	assert(S:Streak(p) == 0 and not (first and string.find(p:GetAttribute("Titles") or "", first.text, 1, true)), "The row goes on after a fall")
	assert(t.coins(q) >= before + cfg.pay + cfg.bounty, "Ending a row is worth nothing")
	return { kos = p:GetAttribute("KOs") }
end
