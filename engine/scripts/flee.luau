--!strict
-- How a tester gets things out of a maze: it walks around the hunter, runs to a
-- safe place when it is seen and takes several at once if it dares to.
-- `skill` 0 keeps walking straight on, 1 always turns away.
return function(world: any, p: any, r: any, skill: number, sprint: () -> ())
	local hunter = world.system("npc/hunter")
	if not hunter then
		return nil
	end
	local run = { hunter = hunter, stay = false, dare = 0.7 }
	local map = world.workspace:FindFirstChild("Map")
	local brave = true
	local was = false
	local within: string?, gone: string? = nil, nil
	local function field(at: any): string?
		for _, maze in hunter.cfg.mazes do
			local floor = map:FindFirstChild(maze.area):FindFirstChild("Floor")
			local d = floor.CFrame:PointToObjectSpace(at)
			if math.abs(d.X) < floor.Size.X / 2 and math.abs(d.Z) < floor.Size.Z / 2 then
				return maze.area
			end
		end
		return nil
	end
	run.field = field
	function run.goal(): any
		if not hunter.cfg.share or p:GetAttribute("Led") == "hunter" then
			return p:GetAttribute("GoalAt")
		end
		local area = hunter.cfg.mazes[p:GetAttribute("Maze") or 1].area
		return hunter:Safe(area)[1] + r.Vector3.new(0, 3.5, 0)
	end
	-- Outside: around the mazes and in by the door, like somebody who cannot walk
	-- through walls. Gives the next point on the way.
	local sites: { any } = {}
	for _, maze in hunter.cfg.mazes do
		local floor = map:FindFirstChild(maze.area):FindFirstChild("Floor")
		local w, d = floor.Size.X / 2, floor.Size.Z / 2
		local site = { area = maze.area, floor = floor, w = w, d = d, corners = {} :: { any } }
		site.door = hunter:Door(maze.area)
		for _, c in { { -1, -1 }, { 1, -1 }, { 1, 1 }, { -1, 1 } } do
			table.insert(site.corners, floor.CFrame:PointToWorldSpace(r.Vector3.new(c[1] * (w + 6), 0, c[2] * (d + 6))))
		end
		table.insert(sites, site)
	end
	local function clear(a: any, b: any): boolean
		for _, site in sites do
			local p0, p1 = site.floor.CFrame:PointToObjectSpace(a), site.floor.CFrame:PointToObjectSpace(b)
			local low, high = 0, 1
			for _, axis in { { p0.X, p1.X, site.w }, { p0.Z, p1.Z, site.d } } do
				local from, way, half = axis[1], axis[2] - axis[1], axis[3]
				if math.abs(way) < 1e-6 then
					if math.abs(from) >= half then
						low, high = 1, 0
					end
				else
					local t0, t1 = (-half - from) / way, (half - from) / way
					low, high = math.max(low, math.min(t0, t1)), math.min(high, math.max(t0, t1))
				end
			end
			if high - low > 1e-4 then
				return false
			end
		end
		return true
	end
	function run.around(goal: any): any
		local here = p.Character.PrimaryPart.Position
		local mine, theirs = field(here), field(goal)
		if mine == theirs and mine then
			return goal
		end
		for _, site in sites do
			if site.area == mine then
				return site.door
			end
		end
		local target = goal
		for _, site in sites do
			if site.area == theirs then
				target = site.door
				-- Straight in front of the door: in.
				local pad = hunter:Safe(site.area)[1]
				local into = r.Vector3.new(pad.X - target.X, 0, pad.Z - target.Z).Unit
				local off = r.Vector3.new(here.X - target.X, 0, here.Z - target.Z)
				local along = off:Dot(into)
				if off.Magnitude < 4.5 or along > 0 and (off - into * along).Magnitude < 4.5 then
					return pad
				end
			end
		end
		if clear(here, target) then
			return target
		end
		local nodes = { target }
		for _, site in sites do
			for _, corner in site.corners do
				table.insert(nodes, corner)
			end
		end
		-- Shortest way backwards from the target.
		local cost: { number } = { 0 }
		local done: { [number]: boolean } = {}
		local best, least = target, math.huge
		for _ = 1, #nodes do
			local pick = nil :: number?
			for i = 1, #nodes do
				if not done[i] and cost[i] and (not pick or cost[i] < cost[pick]) then
					pick = i
				end
			end
			if not pick then
				break
			end
			done[pick] = true
			local node = nodes[pick]
			local far = (r.Vector3.new(node.X, here.Y, node.Z) - here).Magnitude
			if far > 4 and cost[pick] + far < least and clear(here, node) then
				best, least = node, cost[pick] + far
			end
			for i, other in nodes do
				local long = cost[pick] + (other - node).Magnitude
				if not done[i] and (not cost[i] or long < cost[i]) and clear(node, other) then
					cost[i] = long
				end
			end
		end
		return best
	end
	-- How long a way is and how close it comes to a hunter.
	local function judge(area: string, here: any, to: any, feared: { any }): (number, { any })
		local way = hunter:Way(area, here, to)
		local long, near, last = 0, math.huge, here
		for i, at in way do
			long += (r.Vector3.new(at.X, here.Y, at.Z) - r.Vector3.new(last.X, here.Y, last.Z)).Magnitude
			last = at
			for _, h in feared do
				near = math.min(near, (r.Vector3.new(h.at.X, at.Y, h.at.Z) - at).Magnitude + i * 1.5)
			end
		end
		return long + (if near < 26 then (26 - near) * 12 else 0), way
	end
	-- One fifth of a second. False when there is nothing to do in here.
	function run.step(): boolean
		local here = p.Character.PrimaryPart.Position
		local area = field(here)
		if not area or not p:GetAttribute("Open_" .. area) then
			within, gone = nil, nil
			return false
		end
		-- Walkers cross walls here, players do not. Only the door leads in.
		local door = hunter:Safe(area)[1]
		local far = (r.Vector3.new(door.X, here.Y, door.Z) - here).Magnitude
		within = if far < 7 then area else within
		if within ~= area then
			return false
		end
		local carried, limit = p:GetAttribute("Carried") or 0, p:GetAttribute("Limit") or 3
		-- Done in here, or there is something to buy: back to the door.
		local led = not hunter.cfg.share or p:GetAttribute("Led") == "hunter"
		local gear = led and tostring(p:GetAttribute("Objective")):match("^Get better gear") ~= nil
		local leave = carried == 0 and not run.stay and (gear or hunter.cfg.mazes[p:GetAttribute("Maze") or 1].area ~= area)
		gone = if leave then gone else nil
		if leave and (far < 7 or gone == area) then
			gone = area
			return false
		end
		local hunted = p:GetAttribute("Hunted") == true
		if hunted and not was then
			brave = math.random() < skill
		end
		was = hunted
		local feared = {}
		for _, h in hunter:List() do
			if h.area == area then
				table.insert(feared, h)
			end
		end
		local best, least = nil :: any, math.huge
		if (hunted and brave) or carried >= math.max(1, math.floor(limit * run.dare + 0.5)) then
			for _, at in hunter:Safe(area) do
				local cost, way = judge(area, here, at, feared)
				if cost < least then
					best, least = way, cost
				end
			end
			if hunted then
				sprint()
			end
		elseif leave then
			local _, way = judge(area, here, door, feared)
			best = if #way > 0 then way else { door }
		else
			for _, thing in hunter:Things() do
				if thing.area == area then
					local cost, way = judge(area, here, thing.at, if skill > 0.3 then feared else {})
					if #way == 0 then
						way = { thing.at }
					end
					if cost < least then
						best, least = way, cost
					end
				end
			end
		end
		if not best or #best == 0 then
			world.run(0.2)
			return true
		end
		-- Along the corridors, never through a wall.
		local human = p.Character:FindFirstChildOfClass("Humanoid")
		local left, at = human.WalkSpeed * 0.2, here
		for _, to in best do
			local way = r.Vector3.new(to.X - at.X, 0, to.Z - at.Z)
			local part = math.min(left, way.Magnitude)
			if part > 0.01 then
				at += way.Unit * part
				left -= part
			end
			if left <= 0.01 then
				break
			end
		end
		local look = at + (at - here)
		world.move(p, if (look - at).Magnitude > 0.05 then r.CFrame.lookAt(at, look) else r.CFrame.new(at))
		world.run(0.2)
		return true
	end
	-- In the window that opens at the stand, everything one can afford.
	function run.buy(client: any): number
		local n = 0
		for _ = 1, 8 do
			local offer = nil :: any
			for _, item in hunter.cfg.gear do
				local price = item.prices[(p:GetAttribute("Gear_" .. item.key) or 0) + 1]
				if price and price <= (p:GetAttribute("Coins") or 0) and (not offer or price < offer) then
					offer = price
				end
			end
			if not offer or not client.click(client.system("npc/hunter").short(offer)) then
				break
			end
			world.run(1)
			n += 1
		end
		if n > 0 and not client.click("X") then
			client.click("Close")
		end
		return n
	end
	return run
end
