return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	t.run(1)
	local hatched = t.hear(S.Hatched)
	-- Buying at the egg, with the odds in front of one.
	local egg = cfg.eggs[1]
	t.rich(p, 0)
	t.go(p, egg.spot)
	local prompt = t.world.workspace:FindFirstChild("Egg" .. egg.key, true):FindFirstChildOfClass("ProximityPrompt")
	prompt.Triggered:Fire(p)
	t.run(0.3)
	local card = t.server("ui/card")
	local spec = card:Get(p, "egg")
	assert(spec and #spec.rows == #egg.pets and spec.rows[1].value:find("%%"), "The odds are not shown before one pays")
	t.fits("Card_egg")
	local before = #t.it:Along(p)
	assert(not t.ask(p, "card", { id = "egg", key = "open" }) and hatched.n == 0, "An egg without coins")
	t.rich(p, egg.price * 20)
	local rich = t.coins(p)
	prompt.Triggered:Fire(p)
	t.run(0.3)
	assert(t.ask(p, "card", { id = "egg", key = "open" }) and hatched.n == 1 and t.coins(p) == rich - egg.price, "The egg does not open, or costs something else")
	t.run(0.5)
	assert(#S:Along(p) == math.min(cfg.along, before + 1), "The pet does not come along")
	-- It follows.
	local root = t.root(p)
	t.go(p, root.Position + t.roblox.Vector3.new(0, 0, 40))
	t.run(4)
	local pet = S:Along(p)[1]
	assert((pet.w.at - t.root(p).Position).Magnitude < 15, "The pet stays behind")
	-- Equal ones become a stronger one, and the bonus grows.
	local key = nil
	for _, k in cfg.kinds do
		for _, v in k.stats do
			key = key or (v ~= 1 and k.key or nil)
		end
	end
	for id in S:List(p).list do
		S:Free(p, id)
	end
	assert(#S:Along(p) == 0, "Freed pets follow on")
	local effects = t.server("core/effects")
	local ids = {}
	for i = 1, cfg.combine do
		ids[i] = assert(S:Give(p, key), "No room for a pet")
	end
	assert(#S:Along(p) == math.min(cfg.along, cfg.combine), "More pets along than allowed")
	if cfg.combine > cfg.along then
		assert(not S:Follow(p, ids[cfg.combine]), "One too many follows")
	end
	local two = #S:List(q).list
	assert(not t.ask(q, "shelf", { id = "Pets", row = ids[1], act = "free" }) and #S:List(q).list == two, "Somebody else lets my pet go")
	assert(t.ask(p, "shelf", { id = "Pets", row = ids[1], act = "combine" }), "They do not become one")
	local left = 0
	for _, one in S:List(p).list do
		left += 1
		assert(one.tier == 2, "The wrong one is left")
	end
	assert(left == 1 and not S:Combine(p, ids[1]), "Nothing was used up")
	-- Growing, and everything is still there after coming back.
	local grown = t.hear(S.Grown)
	S:Grow(p, cfg.first * 3)
	assert(grown.n == 1, "It does not grow")
	local factor = nil
	for stat, v in S.rules.total(cfg, { { stats = { coins = 2 }, level = 1, tier = 1 } }) do
		factor = v
	end
	assert(factor == 2)
	-- It helps in a fight.
	t.bare()
	local biter = nil
	for _, k in cfg.kinds do
		biter = if k.bite > 0 then k.key else biter
	end
	if biter then
		S:Free(p, ids[1])
		S:Give(p, biter)
		local targets = t.server("core/targets")
		local dummy = t.server("core/kit"):Make(cfg.kinds[1].model, t.roblox.CFrame.new(t.root(p).Position + t.roblox.Vector3.new(0, 0, -12)), 1, true)
		targets:Add(dummy, { health = 1000, team = "foes" })
		targets:Hurt(dummy, 1, { by = p })
		t.run(2)
		assert(targets:Health(dummy) < 999, "A pet with a bite only watches")
		targets:Remove(dummy)
		dummy:Destroy()
	end
	effects:Factor(p, "coins")
	local had = 0
	for _ in S:List(p).list do
		had += 1
	end
	t.leave(p)
	local again = t.join()
	t.wait("the profile again", 15, function()
		return t.saved(again) ~= nil
	end)
	t.run(1.5)
	local has = 0
	for _ in S:List(again).list do
		has += 1
	end
	assert(has == had and (had == 0 or #S:Along(again) > 0), "Pets are gone after coming back")
	return { hatched = hatched.n }
end
