return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p)
	end)
	local further, stones, took, met, caught = t.hear(S.Further), t.hear(S.Milestone), t.hear(S.Took), t.hear(S.Met), t.hear(S.Caught)
	S:Pace(0)
	local folder = S.folder
	local function there(who: any, far: number, side: number?)
		local at = S:At(far) * t.roblox.CFrame.new(side or 0, 3, 0)
		t.world.move(who, at.Position)
		t.human(who).Health = t.human(who).MaxHealth
		t.run(0.25)
	end
	there(p, 2)
	t.wait("a run", 5, function()
		return t.server("ui/card"):Get(p, "way")
	end)
	t.fits("Card_way")
	assert(S:Distance(p) < 12, "It begins in the middle")
	local most = #folder:GetChildren()
	-- On and on: there is always floor ahead, and what is behind goes away.
	local goal = math.max(600, cfg.ahead * 3)
	local hurt, coins = 0, t.coins(p)
	for far = 8, goal, 8 do
		there(p, far)
		most = math.max(most, #folder:GetChildren())
		local i, sum = 1, 0
		while sum < far do
			sum += S:Piece(i).cfg.long
			i += 1
		end
		assert(folder:FindFirstChild("Piece" .. i), `No floor ahead at {far}`)
		-- Steps onto what lies there.
		for _, thing in S:Things(i) do
			if thing.cfg.does == "take" and took.n < 3 then
				t.world.move(p, thing.at + V.new(0, 2, 0))
				t.run(0.25)
				assert(not thing.model.Parent, "What was taken lies there")
			elseif thing.cfg.does == "hurt" and met.n < 2 then
				t.human(p).Health = t.human(p).MaxHealth
				t.world.move(p, thing.at + V.new(0, 2, 0))
				t.run(0.25)
				hurt += if t.human(p).Health < t.human(p).MaxHealth then 1 else 0
			end
		end
	end
	assert(S:Distance(p) >= goal - 30 and further.n > 20, `Only {S:Distance(p)} studs`)
	assert(cfg.every == 0 or stones.n >= math.floor((goal - 30) / cfg.every), `{stones.n} milestones`)
	local pieces = 0
	for _, piece in cfg.pieces do
		for _, thing in piece.things do
			pieces += if thing.does == "take" then 1 else 0
			assert(thing.does ~= "hurt" or thing.amount == 0 or hurt > 0, "Nothing hurts")
		end
	end
	assert(pieces == 0 or (took.n > 0 and t.coins(p) > coins), "Nothing is collected")
	local long = 0
	for _, piece in cfg.pieces do
		long = math.max(long, 1 / piece.long)
	end
	assert(most <= (cfg.ahead * 2 + cfg.behind) * long + 8, `{most} pieces at once`)
	-- Somebody else begins at the start, and both have floor.
	there(q, 2)
	t.run(0.3)
	assert(folder:FindFirstChild("Piece1") and folder:FindFirstChild("Piece2") and S:Distance(q) < 20, "The second one has no start")
	-- What comes from behind reaches whoever stands still.
	if cfg.chaser.speed > 0 then
		t.client.settle()
		assert(t.mine.Near < math.huge, "Nobody sees what chases them")
		S:Pace(30)
		t.wait("it is there", 120, function()
			t.human(p).MaxHealth, t.human(p).Health = 1e9, 1e9
			return caught.n > 0
		end)
		S:Pace(0)
	end
	local far = S:Distance(p)
	local ended
	S.Over:Connect(function(who: any, n: number)
		ended = if who == p then ended or n else ended
	end)
	S:Restart(p)
	t.run(0.3)
	assert(ended == far and S:Best(p) == far and S:Distance(p) < 20, "The best is not kept")
	S:Pace(1)
	return { far = far, pieces = most }
end
