return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	local right, mistake, found, done = t.hear(S.Right), t.hear(S.Mistake), t.hear(S.Found), t.hear(S.Done)
	local home = S.home.Position
	t.world.move(p, home + V.new(0, 3, 0))
	t.wait("the first round", 5, function()
		return t.server("ui/card"):Get(p, "anomaly")
	end)
	assert(cfg.first == 0 or S:Scene(p) == nil, "The first round already hides something")
	local parts = t.world.workspace.Props
	local function decide(wrong: boolean)
		t.run(1)
		local part = parts:FindFirstChild(if wrong then "SomethingWrong" else "AllAsAlways")
		t.world.move(p, part.Position + V.new(0, 0, if cfg.walk then 0 else 4))
		if not cfg.walk then
			t.world.use(p, part)
		end
		t.run(0.4)
		t.client.settle()
	end
	-- Whoever looks well gets through, and sees what the server means.
	local looks, tries = {}, 0
	while done.n == 0 and tries < cfg.goal + 3 do
		tries += 1
		local scene = S:Scene(p)
		assert(t.mine.Changed == (if scene then scene.change else ""), "The device shows something else")
		if scene then
			looks[scene.change] = true
			local models = t.mine:Models(scene.thing)
			assert(scene.change ~= "gone" or #models == 0, "It is gone and stands there")
			assert(scene.change ~= "twice" or #models == 2, "It is there twice and once")
		end
		local n = right.n
		decide(scene ~= nil)
		assert(right.n == n + 1 and mistake.n == 0, "A right answer is wrong")
		assert((t.root(p).Position - home).Magnitude < 12, "Nobody comes back to the start")
	end
	assert(done.n == 1 and S:Streak(p) == 0, "Nobody gets through")
	-- A mistake starts from nothing, and two players have two scenes.
	decide(S:Scene(p) ~= nil)
	assert(S:Streak(p) == 1, "The count does not start anew")
	assert(cfg.together or S:Streak(q) == 0, "Somebody else counts for me")
	decide(S:Scene(p) == nil)
	assert(mistake.n == 1 and S:Streak(p) == 0, "A mistake costs nothing")
	-- Nobody answers twice in a moment.
	t.run(1)
	S:Answer(p, true)
	assert(not S:Answer(p, true) and not S:Answer(p, false), "Two answers at once")
	-- Every change a thing has can be drawn.
	local net = t.server("core/net")
	for _, thing in cfg.things do
		for _, change in thing.changes do
			net:Send(p, "anomaly", { thing = thing.key, change = change, streak = 0 })
			t.client.settle()
			local models = t.mine:Models(thing.key)
			assert(#models == #S.rules.stand(change, t.roblox.CFrame.new(), 0), `{thing.key} {change} looks like nothing`)
		end
	end
	return { rounds = tries, found = found.n }
end
