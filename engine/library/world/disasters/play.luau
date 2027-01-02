return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	S:End()
	t.run(0.3)
	local warned, began, ended, landed = t.hear(S.Warned), t.hear(S.Began), t.hear(S.Ended), t.hear(S.Landed)
	local ground = S.at
	local by = {}
	for _, k in cfg.kinds do
		by[k.shape] = by[k.shape] or k
	end
	local pushed = 0
	local net = t.server("core/net")
	local send = net.Send
	net.Send = function(self: any, who: any, topic: string, data: any)
		if topic == "push" and who == q then
			pushed += 1
		end
		return send(self, who, topic, data)
	end
	local function whole(k: any, each: ((number) -> ())?)
		for _, who in { p, q } do
			t.human(who).MaxHealth, t.human(who).Health = 1e6, 1e6
		end
		local n = ended.n
		assert(S:Begin(k.key) and not S:Begin(k.key), "Two at the same time")
		assert(t.server("ui/card"):Get(p, "disaster").title == k.name, "Nobody is warned")
		t.run(math.min(0.5, cfg.warn))
		assert(cfg.warn < 1 or (S:Now().share < 0 and began.n < warned.n), "It comes without a warning")
		t.fits("Card_disaster")
		t.wait(k.key .. " ends", cfg.warn + k.seconds + 10, function()
			local now = S:Now()
			if each and now and now.share > 0 then
				each(now.share)
			end
			return ended.n > n
		end)
	end
	-- High up one is safe, down there not, and only who was there is paid.
	if by.rise then
		local k = by.rise
		t.world.move(p, ground + V.new(6, k.high + 12, 0))
		t.world.move(q, ground + V.new(-6, 3, 0))
		whole(k, function()
			t.world.move(p, ground + V.new(6, k.high + 12, 0))
		end)
		assert(t.human(p).Health == 1e6, "It reaches whoever stands high enough")
		assert(k.damage == 0 or t.human(q).Health < 1e6, "It does nothing to whoever stands in it")
		assert(#ended.last[2] >= 2, "Whoever lived through it is not counted")
	end
	if by.fall then
		t.world.move(q, ground + V.new(0, 3, 0))
		landed.n = 0
		whole(by.fall)
		t.client.settle()
		assert(landed.n > 2 and t.mine.Falls > 2, `Only {landed.n} things fell`)
	end
	if by.whirl then
		local k = by.whirl
		pushed = 0
		local from
		whole(k, function(share)
			from = S.rules.whirl
			local run = t.mine:Now()
			if run then
				local eye = ground + S.rules.whirl(run.seed * 20, share * k.seconds, cfg.radius)
				t.world.move(q, eye + V.new(1, 3, 0))
			end
		end)
		assert(from and pushed > 0 and (k.damage == 0 or t.human(q).Health < 1e6), "It throws nobody")
	end
	if by.wave then
		pushed = 0
		t.world.move(q, ground + V.new(0, 3, 0))
		t.world.move(p, ground + V.new(3, by.wave.high + 12, 0))
		whole(by.wave, function()
			t.world.move(p, ground + V.new(3, by.wave.high + 12, 0))
			if pushed == 0 then
				t.world.move(q, ground + V.new(0, 3, 0))
			end
		end)
		assert(pushed > 0 and t.human(p).Health == 1e6, "It passes whoever it meets, or reaches too high")
	end
	if by.quake then
		pushed = 0
		whole(by.quake)
		assert(by.quake.power == 0 or pushed > 0, "The ground shakes nobody")
	end
	-- Somebody who falls is not paid, and it can be ended early.
	local k = cfg.kinds[1]
	t.world.move(p, ground + V.new(6, 3, 0))
	t.world.move(q, ground + V.new(-6, 3, 0))
	t.human(p).Health, t.human(q).Health = 1e6, 1e6
	S:Begin(k.key)
	t.wait("it begins", cfg.warn + 5, function()
		return S:Now().share > 0
	end)
	t.server("core/targets"):Hurt(q, 1e12, { kind = "probe" })
	t.wait("it ends", k.seconds + 10, function()
		return not S:Now()
	end)
	assert(not table.find(ended.last[2], q), "Somebody who fell lived through it")
	S:Begin()
	S:End()
	t.run(0.3)
	assert(not S:Now() and not t.server("ui/card"):Get(p, "disaster") and #ended.last[2] == 0, "It goes on after its end")
	net.Send = send
	return { disasters = ended.n }
end
