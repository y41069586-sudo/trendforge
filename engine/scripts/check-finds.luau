--!strict
-- Hidden things, levels, badges and the board of the best, each tried by two
-- players: once from too far away, once right, once too often.
return function(world: any, config: any, evidence: { [string]: any }, r: any, levelled: { [any]: number })
	local map = world.workspace:FindFirstChild("Map")
	local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
	local save = world.system("core/save")
	local function coins(who: any): number
		return who:GetAttribute("Coins") or 0
	end
	local function near(who: any, part: any, far: number)
		world.move(who, part.Position + r.Vector3.new(far, 2, 0))
	end

	local hunt = config.systems["world/secrets"]
	if hunt then
		local p, q = world.join(spawn), world.join(spawn)
		world.enter({ p, q })
		world.run(1)
		assert(#hunt.finds > 0, "Nothing is hidden")
		local site, rooms = config.world.site, {}
		for _, room in config.world.rooms do
			rooms[room.id] = room
		end
		local gate = hunt.sealed ~= "" and map:FindFirstChild(hunt.sealed):FindFirstChild("Price")
		local rare = hunt.sealed ~= "" and map:FindFirstChild(hunt.sealed):FindFirstChild("Rare0")
		local begin = world.now
		local last = #hunt.finds
		if hunt.finds[last].tier > 1 then
			local part = map:FindFirstChild(`Find{last}_P0`, true)
			near(p, part, 4)
			world.use(p, part)
			assert(not (save:Get(p).secrets or {})[hunt.finds[last].name], "A later set can be taken at once")
		end
		for i, find in hunt.finds do
			local part = assert(map:FindFirstChild(`Find{i}_P0`, true), "Not on the map: " .. find.name)
			local room = assert(rooms[find.area], "Its area does not exist: " .. find.name)
			assert(
				math.abs(part.Position.X - room.x * site.step) <= room.area.width / 2
					and math.abs(part.Position.Z - room.z * site.step) <= room.area.depth / 2,
				"The hint names the wrong area: " .. find.name
			)
			near(p, part, 14)
			assert(not world.use(p, part), "Can be picked up from far away: " .. find.name)
			near(p, part, 4)
			-- The first step into a new area pays too, wait for that.
			world.run(0.8)
			local had = coins(p)
			assert(world.use(p, part), "Cannot be picked up: " .. find.name)
			local after, before = coins(p), levelled[p] or 0
			assert(after - had >= find.coins, "Pays too little: " .. find.name)
			world.use(p, part)
			assert(coins(p) == after + (levelled[p] or 0) - before, "Pays twice: " .. find.name)
			evidence.secretsFound = i
			if gate and i == hunt.need - 1 then
				world.move(p, gate.Position + r.Vector3.new(0, 2, -5))
				world.use(p, gate)
				after, before = coins(p), levelled[p] or 0
				assert(not p:GetAttribute("Open_" .. hunt.sealed), "The sealed place opens too early")
				world.move(p, rare.Position + r.Vector3.new(0, 1, 0))
				-- Whoever climbs over it has discovered the place, no more.
				world.run(0.8)
				after, before = coins(p), levelled[p] or 0
				world.use(p, rare)
				assert(coins(p) == after + (levelled[p] or 0) - before, "The treasure can be taken through the barrier")
			end
		end
		assert(coins(q) == 0 or not next(save:Get(q).secrets or {}), "Somebody else gets the finds too")
		assert(#string.split(p:GetAttribute("Secrets"), ",") == #hunt.finds, "The window does not know the finds")
		if gate then
			world.move(p, gate.Position + r.Vector3.new(0, 2, -5))
			assert(world.use(p, gate) and p:GetAttribute("Open_" .. hunt.sealed) == true, "The sealed place stays shut")
			world.move(p, rare.Position + r.Vector3.new(0, 1, 0))
			local had = coins(p)
			assert(world.use(p, rare) and coins(p) - had >= hunt.treasure, "The treasure pays nothing")
			local before = levelled[p] or 0
			had = coins(p)
			world.use(p, rare)
			assert(coins(p) == had + (levelled[p] or 0) - before, "The treasure never ends")
			world.run(hunt.respawn + 1)
			world.move(p, rare.Position + r.Vector3.new(0, 1, 0))
			world.use(p, rare)
			assert(coins(p) >= had + hunt.treasure, "The treasure does not come back")
			assert(not q:GetAttribute("Open_" .. hunt.sealed), "The sealed place opens for everybody")
			evidence.sealOpened = 1
		end
		-- Walking through every area once is a discovery each time.
		local seen = 0
		world.system("world/secrets").Spotted:Connect(function(who)
			if who == q then
				seen += 1
			end
		end)
		for _ = 1, 2 do
			for _, room in config.world.rooms do
				if room.area.role ~= "plot" then
					world.move(q, r.Vector3.new(room.x * site.step, room.area.height + 4, room.z * site.step))
					world.run(0.7)
				end
			end
		end
		local places = 0
		for _, room in config.world.rooms do
			places += if room.area.role ~= "plot" and room.id ~= config.world.spawn then 1 else 0
		end
		assert(seen == places, `{seen} of {places} places are discovered once`)
		evidence.placesDiscovered = seen
		if hunt.lead then
			world.run(1.5)
			local all = world.game:GetService("ReplicatedStorage").Trendforge:GetAttribute("Objective")
			-- A course says it with its own line.
			local course = config.systems["world/checkpoints"] ~= nil
			assert(course or (q:GetAttribute("Objective") or all or "") ~= "", "Nobody says what to do")
		end
		evidence.secondsToAllSecrets = math.floor(world.now - begin)
		world.leave(p)
		world.leave(q)
	end

	local levels = config.systems["player/levels"]
	if levels then
		local p = world.join(spawn)
		world.enter({ p })
		world.run(1)
		local system = world.system("player/levels")
		assert(system:Level(p) == 1 and p:GetAttribute("Level") == 1, "A new player does not start at level 1")
		local rewards = world.system("economy/rewards")
		local first = levels.points[1]
		rewards:Count(p, first.stat, math.ceil(levels.first / first.points))
		local had = coins(p)
		world.run(1.2)
		assert(system:Level(p) >= 2, "Counting brings no level")
		assert(coins(p) >= had + levels.coins, "A level pays nothing")
		local head = p.Character:FindFirstChild("Head")
		local tag = head and head:FindFirstChild("LevelTag")
		assert(tag and tag:FindFirstChild("Text").Text:find("evel " .. system:Level(p)), "Nobody sees the level")
		local top = 0
		for _, rank in levels.ranks do
			top = math.max(top, rank.level)
		end
		while system:Level(p) < top do
			system:Give(p, 1e9)
			world.run(1.2)
		end
		if #levels.ranks > 0 then
			assert(p:GetAttribute("Rank") == levels.ranks[#levels.ranks].name, "The last rank is never reached")
		end
		evidence.levelReached = system:Level(p)
		world.leave(p)
	end

	local badges = config.systems["meta/badges"]
	if badges then
		local p = world.join(spawn)
		world.enter({ p })
		world.run(1)
		local rewards, won = world.system("economy/rewards"), {}
		world.system("meta/badges").Awarded:Connect(function(who, name)
			if who == p then
				won[name] = (won[name] or 0) + 1
			end
		end)
		local counted: { [string]: number } = {}
		for _, badge in badges.badges do
			local left = badge.count - (counted[badge.stat] or 0)
			if left > 1 and badge.stat ~= "Minutes" then
				rewards:Count(p, badge.stat, left - 1)
				world.run(1.1)
				assert(not won[badge.name], "Comes one too early: " .. badge.name)
				left = 1
			end
			if left > 0 then
				rewards:Count(p, badge.stat, left)
				counted[badge.stat] = badge.count
			end
		end
		world.run(#badges.badges + 3)
		for _, badge in badges.badges do
			assert(won[badge.name] == 1, `{badge.name} is awarded {won[badge.name] or 0} times`)
		end
		evidence.badges = #badges.badges
		world.leave(p)
	end

	local board = config.systems["meta/leaderboard"]
	if board then
		local p, q = world.join(spawn), world.join(spawn)
		world.enter({ p, q })
		world.run(1)
		local rewards = world.system("economy/rewards")
		if board.stat ~= "" then
			-- More than anybody before them on this server ever had.
			local most = 0
			for _, row in world.system("meta/leaderboard"):Rows() do
				most = math.max(most, row.value)
			end
			-- Those who tried the badges are not on the board yet, it asks rarely.
			for _, badge in if badges then badges.badges else {} do
				most = math.max(most, badge.count)
			end
			if levels then
				most += math.ceil(levels.first / levels.points[1].points)
			end
			rewards:Count(p, board.stat, most + 5)
			rewards:Count(q, board.stat, most + 9)
			world.run(6)
			local rows = world.system("meta/leaderboard"):Rows()
			assert(rows[1] and rows[1].key == "u:" .. q.UserId and rows[1].value >= most + 9, "The best one does not stand first")
			local face = map:FindFirstChild("Board_P0", true)
			if face then
				local text = face:FindFirstChild("Scores"):FindFirstChild("Lines").Text
				assert(text:find(board.title, 1, true) and text:find(q.DisplayName, 1, true), "The board does not name the best one")
				evidence.boardRows = #rows
			end
		end
		for _, column in board.list do
			local value = assert(p:FindFirstChild("leaderstats"), "No player list"):FindFirstChild(column.name)
			assert(value.Value == math.floor(p:GetAttribute(column.attribute) or 0), "Wrong number in the player list: " .. column.name)
		end
		world.leave(p)
		world.leave(q)
	end
end
