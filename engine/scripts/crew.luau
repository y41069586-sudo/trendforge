--!strict
-- How testers fly a plane people walk around in: one keeps it in the air with the
-- levers of the panel, the others fetch the tool the goal asks for, run to what is
-- broken and hold the button. They only send what a device can send, and walk at
-- walking speed. `world.run` belongs to the caller, so everybody acts at once.
return function(world: any, r: any)
	local deck = world.system("vehicle/deck")
	if not deck then
		return nil
	end
	local crew = { deck = deck }
	local holds: { [any]: { prompt: any, left: number } } = {}
	local sent: { [string]: number } = {}
	local stick = ""
	local pressed, pulled = 0, 0
	local felt: { fly: any, vy: number, at: number } = { fly = nil, vy = 0, at = 0 }
	local function lever(p: any, what: string, value: number)
		if sent[what] ~= value then
			sent[what] = value
			world.tell(p, "deck", { what = what, value = value })
		end
	end
	-- One look at the instruments. Follows the way to the end of the route, or to
	-- the next place to come down on if nothing pushes any more.
	function crew.steer(p: any)
		local f, c = deck.fly, deck.cfg
		local running, sound = 0, 0
		for i, e in f.engines do
			if e.broken then
				continue
			end
			sound += 1
			running += if e.on then 1 else 0
			if not e.on and f.fuel > 0 then
				sent["engine"] = nil
				lever(p, "engine", i)
				return
			end
		end
		local x, y = 0, 0
		if not f.flown then
			if running > 0 then
				lever(p, "brake", 0)
				lever(p, "throttle", 1)
				lever(p, "flaps", 0.5)
			end
			x = math.clamp(-f.heading / 6 - f.side / 60, -1, 1)
			y = if f.vx > c.stall * 1.02 then 1 else 0
		elseif f.ground then
			lever(p, "throttle", 0)
			lever(p, "brake", 1)
			x = math.clamp(-f.heading / 6 - f.side / 60, -1, 1)
		else
			local goal = deck.goal
			-- Somewhere on the way there is fuel, and the tank wants it.
			goal = deck.rules.pump(f, deck.strips) or goal
			if sound == 0 or f.fuel <= 0 then
				goal = deck.rules.ahead(deck.strips, f.x) or goal
			end
			local left = goal.at + math.min(120, goal.length * 0.1) - f.x
			local near = left < 3000
			local want = math.clamp(left * 0.11, 0, 260)
			local climb = if f.y > 15 then math.clamp((want - f.y) * 0.25, -14, 17) elseif f.y > 7 then -5 else -3
			if not near and f.y < 60 then
				-- Away from the ground first, gently.
				climb = if f.vx > c.stall * 1.5 then 9 else 4
			elseif f.vx < c.stall * 1.12 then
				climb = math.min(climb, -4)
			elseif f.vx < c.stall * 1.45 then
				climb = math.min(climb, 6)
			end
			-- Whoever feels the nose come up lets go before it is too much.
			local lift = if f == felt.fly then (f.vy - felt.vy) / math.max(0.05, world.now - felt.at) else 0
			felt = { fly = f, vy = f.vy, at = world.now }
			y = math.clamp((climb - f.vy - lift * 0.35) * 0.14, -1, 1)
			-- What jammed is pulled again until it moves.
			if near and goal.kind ~= "river" and f.gear < 0.05 and world.now - pulled > 2 then
				sent["gear"] = nil
				pulled = world.now
			end
			lever(p, "gear", if near and goal.kind ~= "river" then 1 else 0)
			lever(p, "flaps", if near then 1 else 0)
			local quick = if near then c.stall * 1.32 else c.cruise * (if climb > 6 then 1.2 else 0.92)
			lever(p, "throttle", math.clamp(math.round((0.55 + (quick - f.vx) * 0.04) * 10) / 10, 0, 1))
			-- A game may ask for a place beside the way, such as a gap in the clouds.
			local root = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
			local beside = tonumber(root and root:GetAttribute("SteerTo"))
			local aim = if beside
				then math.clamp((beside - f.side) * 0.55 - f.heading * 1.5, -38, 38)
				else math.clamp(-(f.side) * 0.12 - f.heading * 1.6, -22, 22)
			x = math.clamp((aim - f.roll) / 14, -1, 1)
		end
		x, y = math.round(x * 5) / 5, math.round(y * 5) / 5
		if stick ~= `{x} {y}` then
			stick = `{x} {y}`
			world.tell(p, "stick", { x = x, y = y })
		end
	end
	local function best(at: any): any
		local found, reach = nil, 9
		for _, prompt in world.prompts do
			local part = prompt.Parent
			-- Nobody with work to do sits down on a bench beside it.
			if part and prompt.Enabled and part:IsA("BasePart") and (not part:IsA("Seat") or part == deck.wheel) then
				local d = (part.Position - at).Magnitude
				if d < reach then
					found, reach = prompt, d
				end
			end
		end
		return found
	end
	-- Whoever flies: through the checklist, into the air, down for fuel, home. Alone
	-- they leave the wheel for whatever breaks, with air below and nothing ahead.
	function crew.pilot(p: any, dt: number, alone: boolean, mend: boolean)
		local f, seated = deck.fly, deck:Pilot() == p
		local function wheel()
			local before = p:GetAttribute("GoalAt")
			p:SetAttribute("GoalAt", deck.wheel.Position)
			crew.help(p, dt)
			p:SetAttribute("GoalAt", before)
		end
		if f.phase == "parked" then
			local check = if deck.halt then nil else deck.cfg.checks[deck.checked + 1]
			if deck.halt and not deck.halt.full then
				if seated then
					world.sit(p, nil)
				end
				crew.fresh()
				crew.help(p, dt)
			elseif deck.halt and p:GetAttribute("GoalAt") and not seated and (p.Character.PrimaryPart.Position - deck.floor.Position).Y < 0 then
				crew.help(p, dt)
			elseif check and check.spot ~= "" then
				if alone then
					local before = p:GetAttribute("GoalAt")
					p:SetAttribute("GoalAt", deck.at[check.spot].Position)
					crew.help(p, dt)
					p:SetAttribute("GoalAt", before)
				end
			elseif not seated then
				wheel()
			elseif check then
				-- With buttons a hand presses them, one after the other.
				local key
				for i, row in deck.cfg.buttons do
					key = if row.check == deck.checked + 1 then i else key
				end
				if not key then
					world.tell(p, "deck", { what = "check", value = deck.checked + 1 })
				elseif world.now - pressed > 1.8 then
					world.tell(p, "deck-press", { index = key, way = 1 })
					pressed = world.now
				end
			else
				crew.steer(p)
			end
			return
		end
		local troubles = world.system("core/troubles")
		local open = if alone and mend and troubles then #troubles:Open() else 0
		local calm = f.phase == "flying" and deck.rules.calm(f, deck.strips, deck.goal.at)
		if open > 0 and calm and (not seated or f.y > 130 and math.abs(f.roll) < 14 and f.vx > deck.cfg.stall * 1.25) then
			if seated then
				-- Who has an autopilot lets it fly meanwhile.
				for i, row in deck.cfg.buttons do
					if row.does == "auto" and not f.auto.on then
						world.tell(p, "stick", { x = 0, y = 0 })
						stick = "0 0"
						world.tell(p, "deck-press", { index = i, way = 1 })
					end
				end
				world.sit(p, nil)
			end
			crew.help(p, dt)
		elseif seated then
			-- One hand flies, the other does what the screen asks for within reach.
			local ask = p:GetAttribute("FocusAt")
			if mend and (holds[p] or ask and f.phase == "flying" and (ask - p.Character.PrimaryPart.Position).Magnitude < 9) then
				local before = p:GetAttribute("GoalAt")
				if not holds[p] then
					local prompt = best(ask)
					if prompt then
						prompt.PromptButtonHoldBegan.fire(p)
						holds[p] = { prompt = prompt, left = prompt.HoldDuration + 0.4 }
					end
				else
					crew.help(p, dt)
				end
				p:SetAttribute("GoalAt", before)
			end
			crew.steer(p)
		else
			wheel()
		end
	end
	-- Forgets what the levers were set to, for the next flight.
	function crew.fresh()
		table.clear(sent)
		stick = ""
	end
	-- One step of somebody who does what the goal on the screen says.
	function crew.help(p: any, dt: number, speed: number?): boolean
		local at = p:GetAttribute("GoalAt")
		local here = p.Character.PrimaryPart.Position
		local hold = holds[p]
		if hold then
			hold.left -= dt
			if not hold.prompt.Parent or not hold.prompt.Enabled then
				holds[p] = nil
			elseif hold.left <= 0 then
				holds[p] = nil
				hold.prompt.Triggered.fire(p)
				hold.prompt.PromptButtonHoldEnded.fire(p)
			end
			return true
		end
		if not at then
			return false
		end
		local way = r.Vector3.new(at.X - here.X, 0, at.Z - here.Z)
		if way.Magnitude > 2.5 or math.abs(at.Y - here.Y) > 4 then
			local far = math.min(way.Magnitude, (speed or 16) * dt / 1.2)
			local to = if way.Magnitude > 0.1 then here + way.Unit * far else here
			world.move(p, r.CFrame.new(to.X, at.Y, to.Z))
			return true
		end
		local prompt = best(at)
		if prompt then
			prompt.PromptButtonHoldBegan.fire(p)
			holds[p] = { prompt = prompt, left = prompt.HoldDuration }
		end
		return true
	end
	return crew
end
