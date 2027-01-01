return function(t: any)
	local S, p, q, V = t.it, t.p, t.q, t.roblox.Vector3
	t.bare()
	local taken = t.hear(S.Taken)
	local function first(own: boolean): any
		for _, thing in S:List() do
			if thing.kind.own == own and #thing.kind.gives > 0 then
				return thing
			end
		end
		return nil
	end
	local far = t.root(p).Position + V.new(0, 300, 0)
	-- One for everybody: whoever is first has it, and it comes back.
	local coin = first(false)
	if coin then
		local before = t.coins(p)
		t.world.move(q, far)
		t.world.move(p, coin.at)
		t.run(0.15)
		assert(taken.n >= 1 and coin.gone and coin.model:GetAttribute("Gone"), "It is not taken")
		if coin.kind.gives[1].kind == "coins" then
			assert(t.coins(p) >= before + coin.kind.gives[1].amount, "It pays nothing")
		end
		t.world.move(p, far)
		t.run(0.3)
		local n = taken.n
		t.world.move(q, coin.at)
		t.run(0.3)
		assert(coin.gone, "Two have the same one")
		t.world.move(q, far)
		assert(taken.n == n or not S.cfg.fields[1] or taken.last[2] ~= nil, "Something is taken by nobody")
		if coin.kind.back > 0 then
			t.run(coin.kind.back + 0.3)
			assert(not coin.gone and not coin.model:GetAttribute("Gone"), "It never comes back")
		end
	end
	-- One for each: both can have it, each once.
	local own = first(true)
	if own then
		t.world.move(p, own.at)
		t.run(0.15)
		assert(own.taken[p] and not own.gone and not own.taken[q], "It is gone for others too")
		local n = taken.n
		t.run(0.3)
		assert(taken.n == n, "One takes it again and again")
		t.world.move(q, own.at)
		t.run(0.15)
		assert(own.taken[q], "The second one gets none")
		t.world.move(p, far)
		t.world.move(q, far)
	end
	-- What falls out of something, for one alone, and gone after a while.
	local key = S.cfg.kinds[1].key
	local ground = t.spawn.Position
	local loot = S:Drop(key, ground + V.new(30, 0, 0), { owner = q, seconds = 3 })
	t.world.move(p, loot.at)
	t.run(0.3)
	assert(loot.model.Parent, "Somebody else takes what fell for me")
	t.world.move(p, far)
	t.run(3)
	assert(not loot.model.Parent, "It lies there for ever")
	-- A row quickly one after the other, and a longer arm.
	t.run(S.cfg.hold + 0.2)
	local field = S:Put({ at = t.roblox.CFrame.new(far + V.new(200, 0, 0)), form = "line", radius = 30, count = 4, height = 0, mix = { { key = key } } })
	assert(#field.list == 4, "A field of four")
	local n = taken.n
	for _, thing in table.clone(field.list) do
		t.world.move(p, thing.at)
		t.run(0.15)
	end
	assert(taken.n == n + 4 and taken.last[4] >= 3, `No streak: {taken.n - n} taken, {taken.last[4]} in a row`)
	field.Remove()
	t.run(1)
	S:Reach(p, "probe", 3)
	local other = S:Drop(key, t.spawn.Position + V.new(60, 0, 0), {})
	t.world.move(p, other.at + V.new(S.cfg.reach * 2, 0, 0))
	t.run(0.2)
	assert(not other.model.Parent, "A magnet pulls nothing")
	S:Reach(p, "probe", nil)
	assert(t.mine.Count > 0, "The device shows nothing of it")
	return { taken = taken.n }
end
