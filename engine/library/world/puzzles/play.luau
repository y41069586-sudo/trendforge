return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	t.bare()
	local done, wrong = t.hear(S.Finished), t.hear(S.Wrong)
	local away = t.spawn.Position + V.new(0, 3, 0)
	local function press(who: any, key: string, i: number)
		local base = S:Pieces(key)[i].base
		t.world.move(who, base.Position + V.new(0, 2, 3))
		t.world.use(who, base)
		t.run(0.1)
	end
	local solved = 0
	local function ends(one: any, who: any)
		assert(S:Solved(one.key) and done.last[1] == one.key and table.find(done.last[2], who), `{one.key} is solved by nobody`)
		assert(t.server("ui/card") and #done.last[2] >= 1, "Nobody is paid")
		solved += 1
	end
	for _, one in cfg.puzzles do
		S:Reset(one.key)
		t.world.move(p, away)
		t.world.move(q, away)
		t.run(0.3)
		local pieces = S:Pieces(one.key)
		local coins = t.coins(p)
		assert(not S:Solved(one.key), "It is solved by itself")
		if one.kind == "order" then
			-- The hints say the way. A wrong one throws back to the start.
			local way = {}
			for i = 1, one.length do
				local letter = string.sub(S:Hint(one.key, i), -1)
				way[i] = string.find(S.rules.letters, letter, 1, true)
			end
			local n = wrong.n
			press(p, one.key, way[1])
			press(p, one.key, if way[2] == way[1] then way[1] % #pieces + 1 elseif #pieces > 1 then way[1] else 1)
			assert(wrong.n == n + 1 or #pieces == 1, "Any order is right")
			t.run(1)
			for _, i in way do
				press(p, one.key, i)
			end
			ends(one, p)
		elseif one.kind == "memory" then
			press(p, one.key, 1)
			-- Somebody who watches sees which piece lights up.
			local most, tries = one.length, 0
			while not S:Solved(one.key) and tries < 15 do
				tries += 1
				local seen, lit = {}, {}
				for i, piece in pieces do
					lit[i] = piece.base.Material == t.roblox.Enum.Material.Neon
				end
				t.wait("the end of the show", 30, function()
					for i, piece in pieces do
						local on = piece.base.Material == t.roblox.Enum.Material.Neon
						if on and not lit[i] then
							table.insert(seen, i)
						end
						lit[i] = on
					end
					return pieces[1].prompt.Enabled
				end)
				assert(#seen >= 1 and #seen <= most, `It shows {#seen} of {most}`)
				for _, i in seen do
					press(p, one.key, i)
				end
			end
			ends(one, p)
		elseif one.kind == "plates" then
			t.world.move(p, pieces[1].base.Position + V.new(0, 3, 0))
			t.run(0.5)
			assert(#pieces == 1 or not S:Solved(one.key), "One plate is enough")
			for i = 2, #pieces do
				if i == 2 then
					t.world.move(q, pieces[2].base.Position + V.new(0, 3, 0))
				else
					local box = t.server("core/kit"):Part("Box", V.new(2, 2, 2), t.roblox.CFrame.new(pieces[i].base.Position + V.new(0, 1.3, 0)), t.roblox.Color3.new(1, 1, 1))
					box.Anchored, box.CanCollide = false, true
				end
			end
			t.run(0.5)
			ends(one, p)
		elseif one.kind == "turn" then
			for i, piece in pieces do
				local tries = 0
				while piece.base.Material ~= t.roblox.Enum.Material.Neon and tries < 4 do
					press(p, one.key, i)
					t.run(0.4)
					tries += 1
				end
			end
			if not S:Solved(one.key) then
				-- One that stood right from the start has to come round once.
				for i in pieces do
					for _ = 1, 4 do
						if not S:Solved(one.key) then
							press(p, one.key, i)
						end
					end
				end
			end
			ends(one, p)
			t.run(0.5)
			for _, piece in pieces do
				assert(piece.model:GetPivot().LookVector:Dot(piece.spot.LookVector) > 0.99, "Solved and it looks away")
			end
		elseif one.kind == "lights" then
			-- From left to right: each one puts out what is left of it, tried with the first pressed and not.
			for round = 1, 2 do
				if S:Solved(one.key) then
					break
				end
				if round == 2 then
					press(p, one.key, 1)
				end
				for i = 2, #pieces do
					if not S:Solved(one.key) and pieces[i - 1].base.Material ~= t.roblox.Enum.Material.Neon then
						press(p, one.key, i)
					end
				end
			end
			ends(one, p)
		elseif one.kind == "code" then
			press(p, one.key, 1)
			assert(t.server("ui/card"):Get(p, "puzzle") and not t.server("ui/card"):Get(q, "puzzle"), "No keypad")
			t.fits("Card_puzzle")
			assert(not t.ask(p, "card", { id = "puzzle", key = "x" }) and not S:Solved(one.key), "Any code is right")
			local code = ""
			for i = 1, one.length do
				code ..= string.sub(S:Hint(one.key, i), -1)
			end
			assert(t.ask(p, "card", { id = "puzzle", key = code }), "The code of the hints is wrong")
			ends(one, p)
		end
		if one.gives[1] and one.gives[1].kind == "coins" then
			assert(t.coins(p) >= coins + one.gives[1].amount, "Whoever solves it gets nothing")
		end
		if one.gate ~= "" and one.gateModel == "" then
			local wall = t.world.workspace.Props:FindFirstChild("Gate_" .. one.key)
			assert(wall and not wall.CanCollide, "The gate stays shut")
			if one.again > 0 then
				t.run(one.again + 1)
				assert(not S:Solved(one.key) and wall.CanCollide, "It does not start anew")
			end
		end
	end
	return { solved = solved }
end
