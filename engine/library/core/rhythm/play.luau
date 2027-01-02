return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	local card = t.server("ui/card")
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local began, done, beats = t.hear(S.Began), t.hear(S.Done), t.hear(S.Beat)
	-- Plays a song on the device, hitting every note as far off as told.
	local function perform(off: number, skip: number?): any
		t.client.settle()
		local state = t.mine:State()
		assert(state, "Nothing runs on the screen")
		local hit = {}
		for _ = 1, 6000 do
			local now = t.world.workspace:GetServerTimeNow() - state.at
			for i, note in state.notes do
				if not hit[i] and now >= note.at + off then
					hit[i] = true
					if not skip or i % skip ~= 0 then
						t.mine:Press(note.lane)
					end
				end
			end
			if not t.mine:State() then
				break
			end
			t.run(1 / 60)
		end
		t.run(0.3)
		return done.last
	end
	for i, song in cfg.songs do
		local coins = t.coins(p)
		assert(S:Begin(p, song.key) and S:Playing(p) == song.key and p:GetAttribute("Rhythm") == song.key, "It does not begin")
		assert(not S:Begin(p, song.key), "Two songs at once")
		-- Nobody is done before the end, nobody has points for what has not come.
		assert(not t.ask(p, "song", { act = "end", score = 1, combo = 1 }), "One is done at once")
		assert(not t.ask(p, "song", { act = "live", score = 90000, combo = 1 }), "Any points are taken")
		if i == 1 then
			-- Looking at the screen takes its time, so it begins anew afterwards.
			t.client.settle()
			t.run(1)
			t.fits("Board")
			S:Stop(p)
			t.run(0.1)
			assert(not S:Playing(p) and not t.mine:State() and S:Begin(p, song.key), "It cannot be stopped and begun again")
		end
		perform(0)
		local r = done.last[3]
		assert(done.n >= 1 and r.stars == 3 and r.share > 0.95, `Whoever hits everything gets {r.share}`)
		if song.gives[1] and song.gives[1].kind == "coins" then
			assert(t.coins(p) >= coins + song.gives[1].amount * 2, "Three stars bring nothing")
		end
		assert(card:Get(p, "song") and t.saved(p).rhythm[song.key] >= 0.95, "No result, or it is not kept")
		if i == 1 then
			t.client.settle()
			t.fits("Card_song")
			-- Less well the second time: fewer points, the best stays.
			assert(t.ask(p, "card", { id = "song", key = "again" }), "One cannot play again")
			perform((cfg.perfect + cfg.good) / 2, 2)
			r = done.last[3]
			assert(r.share < 0.5 and r.stars < 3 and t.saved(p).rhythm[song.key] >= 0.95, `Half of it, and late, is worth {r.share}`)
		end
	end
	assert(beats.n > 5 and began.n >= #cfg.songs, "The server does not hear the beat")
	-- Two at once, with an own ending, and somebody stops.
	local told = 0
	local key = cfg.songs[1].key
	assert(S:Begin({ p, q }, key, function()
		told += 1
	end), "Not together")
	assert(t.ask(q, "song", { act = "stop", score = 0, combo = 0 }) and not S:Playing(q), "Nobody can stop")
	perform(0)
	assert(told == 1, "The code that wanted it hears nothing")
	for _, one in cfg.spots do
		local at = t.server("core/kit"):Spot(one.spot).Position
		for _, part in t.world.workspace.Props:GetDescendants() do
			if part:IsA("BasePart") and part:FindFirstChildOfClass("ProximityPrompt") and (part.Position - at).Magnitude < 3 then
				t.world.move(p, at + t.roblox.Vector3.new(0, 3, 3))
				t.world.use(p, part)
				t.run(0.2)
				assert(card:Get(p, "songs") or S:Playing(p), "The place does nothing")
				S:Stop(p)
				S.card:Hide(p, "songs")
			end
		end
	end
	return { songs = done.n }
end
