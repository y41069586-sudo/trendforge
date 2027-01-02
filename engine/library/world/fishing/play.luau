return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local landed, lost = t.hear(S.Landed), t.hear(S.Lost)
	local water = cfg.waters[1]
	local spot = t.server("core/kit"):Spot(water.spot).Position
	t.world.move(q, spot + V.new(0, 3, water.radius + 60))
	t.run(0.6)
	assert(not t.ask(q, "rod", { down = true }), "Somebody fishes on dry land")
	local function at()
		local from = spot + V.new(0, 3, water.radius + 3)
		t.world.move(p, t.roblox.CFrame.lookAt(from, spot + V.new(0, 3, 0)))
		t.run(0.7)
	end
	at()
	t.client.settle()
	t.fits("Toolbar")
	-- How long somebody waits here is a game's own setting, so a bite is waited for and not counted in tries.
	local function hooked()
		assert(t.ask(p, "rod", { down = true }) and p:GetAttribute("Fishing") == "wait", "Nothing is cast")
		t.ask(p, "rod", { down = false }, true)
		t.wait("a bite", cfg.wait * 3 + 10, function()
			return p:GetAttribute("Fishing") == "bite"
		end)
	end
	hooked()
	t.fits("Fishing")
	local n = lost.n
	t.run(cfg.answer + 0.4)
	assert(lost.n == n + 1 and lost.last[3] == "late" and p:GetAttribute("Fishing") == nil, "It waits for ever")
	-- Whoever lets go while it tears lands it.
	local coins, tries = t.coins(p), 0
	repeat
		tries += 1
		hooked()
		t.ask(p, "rod", { down = true }, true)
		assert(p:GetAttribute("Fishing") == "fight", "There is no fight")
		local red = false
		local told = t.server("core/net")
		local send = told.Send
		told.Send = function(self: any, who: any, topic: string, d: any)
			if topic == "fight" and who == p and d.on then
				red = d.tears
			end
			return send(self, who, topic, d)
		end
		local held = true
		t.wait("the end of the fight", 240, function()
			if held == red and p:GetAttribute("Fishing") == "fight" then
				held = not red
				t.ask(p, "rod", { down = held }, true)
			end
			return p:GetAttribute("Fishing") == nil
		end)
		told.Send = send
	until landed.n > 0 or tries > 4
	assert(landed.n == 1, `Nothing is caught in {tries} fights, {lost.last and lost.last[3]}`)
	local key, kilos = landed.last[2], landed.last[3]
	local one
	for _, f in cfg.fish do
		one = if f.key == key then f else one
	end
	assert(landed.last[4] == true and S:Book(p)[key] == kilos and kilos >= one.small and kilos <= one.big, "It is not in the book")
	assert(one.gives[1] == nil or one.gives[1].kind ~= "coins" or t.coins(p) > coins, "It brings nothing")
	t.run(2)
	-- Walking away takes the line in.
	t.ask(p, "rod", { down = true })
	t.world.move(p, spot + V.new(0, 3, water.radius + 40))
	t.run(0.3)
	assert(p:GetAttribute("Fishing") == nil and not t.world.workspace.Props:FindFirstChild("Bobber"), "The line stays")
	-- A better rod costs its price once.
	for _, rod in cfg.rods do
		if rod.price > 0 then
			t.rich(p, rod.price)
			coins = t.coins(p)
			assert(not t.ask(p, "shelf", { id = "Fishing", row = key, act = "rod" }), "A fish as a rod")
			assert(t.ask(p, "shelf", { id = "Fishing", row = "+" .. rod.key, act = "rod" }) and S:Rod(p).key == rod.key and t.coins(p) == coins - rod.price, "Nobody can buy a rod")
			break
		end
	end
	return { landed = landed.n, tries = tries }
end
