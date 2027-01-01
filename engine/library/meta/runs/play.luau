return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local chosen, ended = t.hear(S.Chosen), t.hear(S.Ended)
	S:Finish(p)
	S:Begin(p)
	t.run(0.2)
	t.server("economy/rewards"):Count(p, cfg.stat, cfg.every)
	t.run(0.3)
	local gui = t.client.gui:FindFirstChild("Cards")
	assert(gui and gui:FindFirstChild("Card" .. math.min(2, #cfg.cards)), "Nothing to choose from")
	assert(not t.ask(p, "runcard", { key = "Nothing" }), "A card that was not offered")
	local effects, before = t.server("core/effects"), chosen.n
	t.run(cfg.wait + 1)
	assert(chosen.n >= before + 1, "The run stands still until somebody chooses")
	local key = chosen.last[2]
	for _, card in cfg.cards do
		if card.key == key then
			for stat, f in card.stats do
				if f ~= 1 then
					assert(math.abs(effects:Factor(p, stat, "run") - f ^ S:Have(p, key)) < 0.01, "The card does nothing")
				end
			end
		end
	end
	local n = ended.n
	t.die(p)
	assert(ended.n == n + 1 and t.saved(p).bestRun >= cfg.every, "The end of a run is not counted")
	assert(S:Have(p, key) == 0 or cfg.auto, "Cards of the last run stay")
	return { cards = chosen.n }
end
