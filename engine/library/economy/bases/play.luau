return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("bases", 10, function()
		return S:Base(p) and S:Base(q)
	end)
	for spot, what in S.Blocked do
		error(`{what} of the map stands in the base at {spot}, move the spot`)
	end
	local stolen, home, caught = t.hear(S.Stolen), t.hear(S.Delivered), t.hear(S.Caught)
	local kind = cfg.kinds[1]
	local before = #(S:Things(p))
	assert(S:Give(p, kind.key) and #(S:Things(p)) == before + 1, "Nothing stands in the base")
	local coins = t.coins(p)
	t.run(2.5)
	assert(t.coins(p) > coins, "It earns nothing")
	local function model(who: any): any
		for _, one in t.world.workspace:FindFirstChild("Props"):GetChildren() do
			if string.sub(one.Name, 1, 6) == "Thing_" and (one:GetPivot().Position - S:Base(who).Position).Magnitude < cfg.size[3] then
				return one
			end
		end
		return nil
	end
	-- Through the lock nobody comes.
	assert(S:Lock(p) and not S:Lock(p) and S:Locked(p) > 0, "The base cannot be locked")
	local thing = assert(model(p), "The thing is not in the world")
	t.world.move(q, thing:GetPivot().Position + V.new(0, 2, 2))
	t.world.use(q, thing.PrimaryPart)
	t.run(0.2)
	assert(stolen.n == 0, "A locked base is robbed")
	t.run(cfg.lock + 0.5)
	t.world.move(q, thing:GetPivot().Position + V.new(0, 2, 2))
	t.world.use(q, thing.PrimaryPart)
	t.run(0.2)
	assert(stolen.n == 1 and q:GetAttribute("Loot"), "Nobody can steal")
	local targets = t.server("core/targets")
	assert(targets:Hostile(p, q), "A thief cannot be hit")
	targets:Hurt(q, 1, { by = p })
	t.run(0.2)
	assert(caught.n == 1 and not q:GetAttribute("Loot") and #(S:Things(p)) == before + 1, "A caught thief keeps it")
	local mine = #(S:Things(q))
	assert(S:Steal(q, p, thing:GetAttribute("Slot")), "It cannot be tried again")
	t.world.move(q, S:Base(q).Position + V.new(0, 3, 0))
	t.run(0.5)
	assert(home.n == 1 and #(S:Things(p)) == before and #(S:Things(q)) == mine + 1, "The thing is there twice or not at all")
	local function kept(who: any): number
		local n = 0
		for _ in t.saved(who).base do
			n += 1
		end
		return n
	end
	assert(kept(q) == mine + 1 and kept(p) == before, "It is not kept")
	-- And one is bought off the belt.
	if cfg.belt ~= "" then
		local offer = t.wait("something on the belt", cfg.each + 2, function()
			for _, one in t.world.workspace:FindFirstChild("Props"):GetChildren() do
				if string.sub(one.Name, 1, 6) == "Offer_" then
					return one
				end
			end
			return nil
		end)
		t.rich(p, 1e9)
		t.world.move(p, offer:GetPivot().Position + V.new(0, 2, 2))
		t.world.use(p, offer.PrimaryPart)
		t.run(0.2)
		assert(#(S:Things(p)) == before + 1, "Nothing can be bought")
	end
	return { stolen = stolen.n }
end
