return function(t: any)
	local S, p, q, cfg, V, C = t.it, t.p, t.q, t.cfg, t.roblox.Vector3, t.roblox.CFrame
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	local shot, snapped = t.hear(S.Shot), t.hear(S.Snapped)
	local kit = t.server("core/kit")
	if cfg.camera then
		t.go(p, t.spawn.Position)
		t.mine:Open()
		t.client.settle()
		assert(t.mine:Active(), "The camera stays down")
		t.fits("Buttons")
		for _, one in cfg.subjects do
			-- Something that is certainly there, in front of the camera.
			local at = t.root(p).Position
			local thing = kit:Part("Probe", V.new(1, 1, 1), C.new(at + V.new(0, 0, -one.size * 2)), t.roblox.Color3.new(1, 0, 0))
			S:Subject(one.key, thing)
			t.run(0.6)
			local function photo(from: any, look: any): boolean
				t.run(0.6)
				return t.ask(p, "photo", { x = from.X, y = from.Y, z = from.Z, lx = look.X, ly = look.Y, lz = look.Z, fov = 70, wide = 1.7 })
			end
			local n = snapped.n
			assert(photo(at, V.new(0, 0, 1)) and S:Stars(p, one.key) == 0, "It counts with the back to it")
			assert(not photo(at + V.new(0, 400, 0), V.new(0, -1, 0)), "The camera is anywhere")
			local coins = t.coins(p)
			local middle = thing.Position + V.new(0, one.size * 0.4, 0)
			assert(photo(at, (middle - at).Unit), "No picture")
			assert(snapped.n == n + 1 and S:Stars(p, one.key) == 3, `It is worth {S:Stars(p, one.key)} stars`)
			assert(not one.gives[1] or one.gives[1].kind ~= "coins" or t.coins(p) >= coins + one.gives[1].amount, "It brings nothing")
			coins = t.coins(p)
			photo(at, (middle - at).Unit)
			assert(t.coins(p) == coins, "It pays twice")
			thing:Destroy()
		end
		-- The button takes a real picture, and the game has its buttons back.
		local taken = t.mine.Taken
		t.run(0.6)
		t.mine:Snap()
		t.run(0.5)
		t.client.settle()
		assert(t.mine.Taken == taken + 1 and shot.n >= 1, "The button does nothing")
		assert(p:FindFirstChild("PlayerGui"):FindFirstChild("PhotoView").Enabled, "The buttons are gone")
		t.fits("Print")
		t.mine:Close()
		assert(not t.mine:Active() and not t.root(p).Anchored, "One is stuck behind the camera")
	end
	if cfg.remember > 0 then
		local ball = kit:Part("Ball", V.new(2, 2, 2), t.spawn, t.roblox.Color3.new(1, 1, 1))
		S:Watch(ball)
		t.go(p, t.spawn.Position)
		for i = 1, 30 do
			ball.Position = t.spawn.Position + V.new(i, 0, 0)
			t.run(0.06)
		end
		local seconds = math.min(1.5, cfg.remember)
		assert(S:Replay("all", { seconds = seconds, speed = 0.5, focus = ball, side = "side" }), "No replay")
		t.run(0.3)
		assert(t.mine:Replaying() and t.mine.Puppets > 1, "Nothing is shown again")
		t.fits("ReplayWord")
		t.wait("the end of the replay", seconds / 0.5 + 4, function()
			return not t.mine:Replaying()
		end)
		assert(t.mine.Replays == 1 and not t.world.workspace:FindFirstChild("Replay"), "Something stays behind")
	end
	return { shots = shot.n, replays = t.mine.Replays }
end
