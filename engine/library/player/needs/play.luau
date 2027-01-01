return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local low, empty = t.hear(S.Low), t.hear(S.Empty)
	local n = cfg.needs[1]
	assert(t.client.gui:FindFirstChild("Needs"), "Nobody sees how they are")
	t.go(p, t.roblox.Vector3.new(400, 20, 400))
	S:Add(p, n.key, -100)
	S:Add(p, n.key, 50)
	t.run(20)
	assert(S:Get(p, n.key) < 50, "It never runs down")
	S:Add(p, n.key, -100)
	t.run(2.5)
	assert(low.n + empty.n >= 1 and empty.n >= 1, "Nobody is warned")
	if n.slow < 1 then
		assert(t.server("core/effects"):Factor(p, "speed", "needs") == n.slow, "Empty and nothing happens")
	end
	for _, food in cfg.foods do
		assert(not t.ask(p, "eat", { item = food.item }), "Eaten out of an empty bag")
		t.server("player/inventory"):Give(p, food.item, 1)
		S:Add(p, food.need, -100)
		t.run(1.5)
		assert(t.ask(p, "eat", { item = food.item }) and S:Get(p, food.need) > 0, food.item .. " fills nobody")
		assert(not t.ask(p, "eat", { item = food.item }), "One is eaten twice")
	end
	for _, place in cfg.places do
		S:Add(p, place.need, -100)
		t.go(p, place.spot)
		t.run(4)
		assert(S:Get(p, place.need) > place.rate, place.spot .. " helps nobody")
	end
	t.die(p)
	assert(S:Get(p, n.key) > 50, "A new body is hungry")
	return { foods = #cfg.foods }
end
