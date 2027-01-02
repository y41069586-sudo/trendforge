return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	local V2 = t.roblox.Vector2
	t.bare()
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	t.run(1.5)
	local filled = t.hear(S.Filled)
	local props = t.world.workspace.Props
	local function go(who: any, one: any): any
		local part = props["Canvas_" .. one.key]
		t.world.move(who, (part.CFrame * t.roblox.CFrame.new(0, 0, -5)).Position)
		t.run(0.1)
		t.world.use(who, part)
		t.run(0.1)
		t.client.settle()
		return part
	end
	for _, one in cfg.boards do
		S:Free(one.key)
		t.world.move(p, t.spawn.Position)
		t.run(0.6)
		go(p, one)
		assert(t.mine.Picked == one.key, "Nobody can draw")
		t.fits("Palette")
		-- A line: at once on the own screen, the same on the server.
		t.mine:Pick(2, cfg.sizes[1])
		t.mine:To(V2.new(2, 2))
		t.mine:To(V2.new(4, 2))
		t.mine:Up()
		t.run(0.3)
		t.client.settle()
		local row = S:Rows(one.key)[2]
		assert(string.sub(row, 2, 4) == "222", `A line looks like {row}`)
		assert(t.mine:Rows(one.key)[2] == row, "The device shows something else")
		-- A step back, and strange orders.
		assert(t.ask(p, "easeldo", { act = "undo" }) and string.sub(S:Rows(one.key)[2], 2, 4) == "...", "No way back")
		t.client.settle()
		assert(t.mine:Rows(one.key)[2] == S:Rows(one.key)[2], "The way back is not shown")
		assert(not t.ask(p, "paint", { board = one.key, points = "a", color = 1, size = cfg.sizes[1], first = true }), "It takes nonsense")
		assert(not t.ask(q, "paint", { board = one.key, points = "1,1", color = 1, size = cfg.sizes[1], first = true }), "Somebody far away draws")
		if one.own then
			assert(not S:Take(q, one.key), "Two on a board for one")
		end
		-- Filled in by the template.
		if #one.template > 0 then
			local n, coins = filled.n, t.coins(p)
			for y, line in one.template do
				for x = 1, #line do
					local sign = string.sub(line, x, x)
					if sign ~= "." then
						t.ask(p, "paint", { board = one.key, points = `{x},{y}`, color = string.find(S.rules.signs, sign, 1, true) - 1, size = 1, first = true }, true)
						t.run(0.12)
					end
				end
			end
			assert(filled.n == n + 1 and S:Match(one.key) >= cfg.match, `The template is {S:Match(one.key)} right`)
			assert(not one.gives[1] or one.gives[1].kind ~= "coins" or t.coins(p) >= coins + one.gives[1].amount, "It pays nothing")
		end
		-- Locked, and whoever walks away stops.
		S:Lock(one.key, true)
		assert(not t.ask(p, "paint", { board = one.key, points = "1,1", color = 1, size = cfg.sizes[1], first = true }), "It is locked and somebody draws")
		S:Lock(one.key, false)
		t.ask(p, "paint", { board = one.key, points = "1,1;3,1", color = 2, size = cfg.sizes[1], first = true })
		t.world.move(p, t.spawn.Position + V.new(0, 0, 200))
		t.run(0.8)
		t.client.settle()
		assert(t.mine.Picked == "", "The brush goes along")
	end
	-- Whoever comes later sees it, and what one keeps comes back.
	local kept
	for _, one in cfg.boards do
		kept = if one.keep and one.own then one else kept
	end
	if kept then
		local before, id = S:Rows(kept.key)[1], p.UserId
		assert(string.find(before, "2"), "Nothing to keep")
		t.leave(p)
		t.run(0.5)
		assert(not string.find(S:Rows(kept.key)[1], "2"), "The board of somebody who left is not free")
		local again = t.join(id)
		t.wait("a profile", 15, function()
			return t.saved(again)
		end)
		assert(S:Take(again, kept.key) and S:Rows(kept.key)[1] == before, "The picture is gone")
	end
	return { boards = #cfg.boards }
end
