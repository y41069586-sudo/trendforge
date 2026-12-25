--!strict
-- How a tester fights: it runs to the nearest enemy it may fight, strikes when it
-- is in reach and leaves marked ground. `skill` 0 never steps aside, 1 always does.
return function(world: any, p: any, r: any, skill: number, strike: (special: boolean) -> ())
	local foes = world.system("npc/foes")
	if not foes then
		return nil
	end
	local rules = foes.rules
	local seen: { [number]: number } = {}
	local ready, special = 0, 0
	-- `stay` fights on although the game already points somewhere else.
	local duel = { foes = foes, dodged = 0, stay = false }
	local function field(at: any): string?
		for _, room in foes.map:GetChildren() do
			local floor = room:FindFirstChild("Floor")
			if floor and room:FindFirstChild("LockPlate") then
				local d = floor.CFrame:PointToObjectSpace(at)
				if math.abs(d.X) < floor.Size.X / 2 and math.abs(d.Z) < floor.Size.Z / 2 then
					return room.Name
				end
			end
		end
		return nil
	end
	duel.field = field
	-- Where the fight goes on. Beside other things to do it only speaks now and
	-- then, the signs of its areas stand there all the time.
	function duel.goal(): any
		if not foes.cfg.share or p:GetAttribute("Led") == "foes" then
			return p:GetAttribute("GoalAt")
		end
		local area = foes.cfg.kinds[p:GetAttribute("Rung") or 1].area
		return foes.map:FindFirstChild(area).Floor.Position + r.Vector3.new(0, 3.5, 0)
	end
	local function go(at: any, look: any, seconds: number)
		local here = p.Character.PrimaryPart.Position
		local way = r.Vector3.new(at.X - here.X, 0, at.Z - here.Z)
		local far = math.min(way.Magnitude, 16 * seconds)
		local to = if far > 0.05 then here + way.Unit * far else here
		local face = r.Vector3.new(look.X, to.Y, look.Z)
		world.move(p, if (face - to).Magnitude > 0.1 then r.CFrame.lookAt(to, face) else r.CFrame.new(to))
		world.run(seconds)
	end
	-- One fifth of a second of fighting. False when there is nobody to fight here.
	function duel.step(): boolean
		local here = p.Character.PrimaryPart.Position
		local home = field(here)
		if not home or not p:GetAttribute("Open_" .. home) then
			return false
		end
		local goal = p:GetAttribute("GoalAt")
		goal = if foes.cfg.share and p:GetAttribute("Led") ~= "foes" then nil else goal
		if goal and not duel.stay and field(goal) ~= home then
			return false
		end
		local class = foes.cfg.classes[p:GetAttribute("Class") or 1]
		local style = rules.styles[class.style]
		local best, least = nil :: any, math.huge
		for _, f in foes:List() do
			if f.area ~= home or f.state == "down" then
				continue
			end
			if f.state == "warn" then
				for _, shape in f.shapes do
					if rules.inside(shape, here.X, here.Z, 1.2) then
						if not seen[f.index] then
							seen[f.index] = if math.random() < skill then 1 else 0
						end
						if seen[f.index] == 1 then
							duel.dodged += 1
							-- The shortest way out: any direction in which it is free.
							local out, near = nil :: any, math.huge
							for i = 0, 15 do
								for _, far in { 4, 8, 12, 16, 20 } do
									local a = i * math.pi / 8
									local to = here + r.Vector3.new(math.sin(a) * far, 0, math.cos(a) * far)
									local free = field(to) == home
									for _, other in f.shapes do
										free = free and not rules.inside(other, to.X, to.Z, 1.5)
									end
									if free and far < near then
										out, near = to, far
									end
								end
							end
							if out then
								go(out, f.at, 0.2)
								return true
							end
						end
					end
				end
			else
				seen[f.index] = nil
			end
			local far = (r.Vector3.new(f.at.X, here.Y, f.at.Z) - here).Magnitude
			if far < least then
				best, least = f, far
			end
		end
		if not best then
			return false
		end
		local size = foes.cfg.kinds[table.find(foes.names, best.name) or 1].size
		local reach = size + math.min(style.reach, 18) - 1.5
		local at = r.Vector3.new(best.at.X, here.Y, best.at.Z)
		if least > reach then
			go(at, at, 0.2)
		else
			go(here, at, 0.02)
			if world.now >= special then
				special = world.now + foes.cfg.rest + 0.3
				ready = world.now + rules.specials[class.style].pace + 0.05
				strike(true)
			elseif world.now >= ready then
				ready = world.now + style.pace + 0.05
				strike(false)
			end
			world.run(0.18)
		end
		return true
	end
	-- In the window that opens at the smith, everything one can afford.
	function duel.buy(client: any): number
		local n = 0
		local offer = foes:Next(p)
		while offer and offer.price <= (p:GetAttribute("Coins") or 0) and n < 8 do
			if not client.click(client.system("npc/foes").short(offer.price)) then
				break
			end
			world.run(1)
			n += 1
			offer = foes:Next(p)
		end
		if n > 0 then
			if not client.click("X") then
				client.click("Close")
			end
		end
		return n
	end
	foes.map = world.workspace:FindFirstChild("Map")
	foes.names = {}
	for i, kind in foes.cfg.kinds do
		foes.names[i] = kind.name
	end
	return duel
end
