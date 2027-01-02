--!strict
-- Flies the plane for everybody on board. The server only keeps numbers, the
-- devices of the players move the land underneath.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local S = {} :: any
local tick = 0.05
type Aboard = { fallen: number? }
local crew: { [Player]: Aboard } = {}
local effects: { [string]: any } = {}
local gone: { [string]: boolean } = {}
local stick = { x = 0, y = 0 }

local function rootOf(p: Player): BasePart?
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end
local function put(p: Player, at: CFrame)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if h and h.Sit then
		h.Sit = false
	end
	if p.Character then
		p.Character:PivotTo(at)
	end
end
local function aside(i: number): CFrame
	-- Four people do not come out on the same spot.
	return CFrame.new(((i - 1) % 2 * 2 - 1) * 1.6, 0, (i - 1) // 2 * 2.4)
end
function S:Pilot(): Player?
	local h = S.seat and S.seat.Occupant
	return if h and h.Parent then Players:GetPlayerFromCharacter(h.Parent) else nil
end
function S:Flying(): boolean
	return S.fly.phase == "flying"
end
function S:Under(): boolean
	-- On the way: from the first roll until it stands again.
	return S.fly.phase ~= "parked" and not S.over
end
function S:Crew(): { Player }
	local list: { Player } = {}
	for p in crew do
		table.insert(list, p)
	end
	table.sort(list, function(a: Player, b: Player)
		return a.UserId < b.UserId
	end)
	return list
end
-- Another system tells this person what to do, see core/troubles.
function S:Busy(_p: Player): boolean
	return false
end
function S:Aboard(p: Player): boolean
	return crew[p] ~= nil
end
function S:Progress(): number
	return math.clamp(S.fly.x / S.last.at * 100, 0, 100)
end
function S:Push(key: string, effect: any?)
	effects[key] = effect
end
-- What the game itself has to say on the card at the end of a flight (who came home,
-- how often it was hit) and the stars it costs. Nil takes a line back.
function S:Note(key: string, text: string?, cost: number?)
	S.notes[key] = if text then { text = text, cost = math.max(0, cost or 0) } else nil
end
-- Something hits it from one side, everybody feels that at once.
function S:Kick(degrees: number)
	local f = S.fly
	if f.phase == "flying" and f.y > 25 then
		-- A knock turns it, it does not stand in another place at once.
		f.turn = math.clamp(f.turn + degrees * 2.6, -90, 90)
		S.net:Send("all", "deck-kick", { roll = degrees })
	end
end
function S:Break(index: number)
	local e = S.fly.engines[index]
	if e then
		e.broken = true
	end
end
function S:Restart(index: number)
	local e = S.fly.engines[index]
	if e then
		e.broken, e.on = false, true
	end
end
function S:Fuel(more: number)
	S.fly.fuel = math.clamp(S.fly.fuel + more, 0, 100)
end
function S:Whole(): number
	local left = 0
	for _, l in S.cfg.loose do
		left += if gone[l.model] then 0 else 1
	end
	return if #S.cfg.loose == 0 then 1 else left / #S.cfg.loose
end
--- This model of the deck moves, turns or vanishes in play: its surface goes with it.
function S:Moves(name: string)
	S.also[name] = true
	for _, piece in S.pieces[name] or {} do
		piece.part:SetAttribute("Moves", true)
	end
end
local function show(name: string, on: boolean)
	for _, part in S.pieces[name] or {} do
		part.part.Transparency = if on then part.clear else 1
		part.part.CanCollide = on and part.solid
	end
end
-- A part of the plane says goodbye. It stays gone until the flight is over.
function S:Drop(name: string): boolean
	for _, l in S.cfg.loose do
		if l.model == name and not gone[name] then
			gone[name] = true
			S:Push("gone:" .. name, { drag = l.drag, roll = l.roll, lift = l.lift })
			S.net:Send("all", "deck-lost", { model = name, name = l.name })
			show(name, false)
			S.Lost:Fire(name)
			return true
		end
	end
	return false
end
function S:Gone(name: string): boolean
	return gone[name] == true
end
local function shake(n: number)
	for _, l in S.cfg.loose do
		if n > 0 and S:Drop(l.model) then
			n -= 1
		end
	end
end

-- Where it comes to a stand beside a place of the map: with room to roll before it.
local function berth(area: string, at: number, length: number): number?
	return if area ~= "" then at + length * 0.35 else nil
end
-- Where it comes down next: to whoever waits on the way, then to the end of it.
local function onward()
	S.goal = S.last
	for _, strip in S.strips do
		if strip.visit and not strip.done then
			S.goal = strip
			return
		end
	end
end
local function begin()
	S.notes = {}
	local n = #S.cfg.goals
	local goal = S.cfg.goals[S.flight % n + 1]
	S.goalInfo = goal
	-- Nobody knows yet that the flight ends elsewhere, the tower tells it.
	S.last = { name = if goal.bound ~= "" then goal.bound else goal.name, kind = goal.kind, at = S.cfg.distance, length = goal.length, width = goal.width, area = goal.area, hand = S.hand, berth = berth(goal.area, S.cfg.distance, goal.length) }
	S.strips = { { name = "the airfield", kind = "runway", at = -200, length = 1500, width = 70 } }
	for _, s in S.cfg.strips do
		if s.flight > 0 and s.flight ~= S.flight % n + 1 then
			continue
		end
		table.insert(S.strips, { name = s.name, kind = s.kind, at = S.cfg.distance * s.from / 100, length = s.length, width = s.width, stop = s.stop or s.visit, visit = s.visit, done = false, say = s.say, area = s.area, hand = S.hand, berth = berth(s.area, S.cfg.distance * s.from / 100, s.length) })
	end
	table.insert(S.strips, S.last)
	onward()
	S.fly = S.rules.new(S.cfg.engines)
	S.over, S.checked, S.halt = false, 0, nil
	-- Only the very first flight begins up there, after that one knows the way.
	S.waits = S.flight == 0 and (S.cfg.aloft > 0 or S.cfg.visit ~= "") and not S.flew
	S.stood = nil
	if S.waits and S.cfg.visit ~= "" then
		for _, strip in S.strips do
			if strip.name == S.cfg.visit and strip.stop then
				S.stood = strip
			end
		end
		assert(S.stood, "vehicle/deck knows no place on the way called " .. S.cfg.visit)
		S.fly.x, S.checked = S.stood.berth or S.stood.at + S.stood.length / 2, #S.cfg.checks
	elseif S.waits then
		S.rules.aloft(S.fly, S.cfg.aloft, S.cfg.distance, S.cfg)
		S.checked = #S.cfg.checks
	end
	S.flags = {}
	for i, row in S.cfg.buttons do
		S.flags[i] = if row.check > 0 and row.check <= #S.cfg.checks then false elseif row.does == "system" then true else row.on
	end
	table.clear(effects)
	for name in gone do
		show(name, true)
	end
	table.clear(gone)
	stick.x, stick.y = 0, 0
end
local function state(): any
	local f = S.fly
	local rpm, on = {}, {}
	for i, e in f.engines do
		rpm[i] = math.round(e.rpm * 100)
		on[i] = if e.broken then 2 elseif e.on then 1 else 0
	end
	local function r(v: number): number
		return math.round(v * 100) / 100
	end
	return {
		x = r(f.x), y = r(f.y), side = r(f.side), vx = r(f.vx), vy = r(f.vy), pitch = r(f.pitch), roll = r(f.roll), heading = r(f.heading),
		throttle = r(f.throttle), flaps = f.flapsWanted, gear = r(f.gear), wheels = f.gearWanted, brake = f.brake,
		rpm = rpm, on = on, fuel = r(f.fuel), phase = f.phase, stall = f.stall, ground = f.ground, slip = r(f.slip),
		spoilers = r(f.spoilers), wings = f.spoilersWanted, reverse = f.reverse,
		auto = { on = f.auto.on, thrust = f.auto.thrust, route = f.auto.route, heading = f.auto.heading, height = f.auto.height, speed = f.auto.speed },
		flags = S.flags,
		-- What tears at the wheel, and how many lamps are out.
		pull = r(S.pull or 0), dark = r(S.dark or 0),
		checked = S.checked, halt = S.halt ~= nil and not S.halt.full,
		flight = S.flight + 1, pilot = (S:Pilot() :: any) and (S:Pilot() :: Player).UserId or 0,
	}
end
local function plan(): any
	return { strips = S.strips, distance = S.cfg.distance, say = S.goalInfo.say, flight = S.flight + 1 }
end
local function publish()
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Flight", S.fly.phase)
	root:SetAttribute("Speed", math.round(S.fly.vx))
	root:SetAttribute("Height", math.round(S.fly.y))
	root:SetAttribute("Progress", math.floor(S:Progress()))
	S.net:Send("all", "deck-state", state())
end
-- Who stands on board, by where they are.
local function count(now: number)
	local floor: BasePart = S.floor
	local balance = {}
	for i, p in Players:GetPlayers() do
		local root = rootOf(p)
		if not root then
			continue
		end
		local at = floor.CFrame:PointToObjectSpace(root.Position)
		-- While it waits for fuel the ground around it belongs to it.
		local around = S.halt ~= nil and S.fly.phase == "parked" and math.abs(at.X) < 120 and math.abs(at.Z) < 120 and at.Y > -S.high - 6
		local inside = around or math.abs(at.X) < floor.Size.X / 2 + 4 and math.abs(at.Z) < floor.Size.Z / 2 + 6 and at.Y > -2 and at.Y < 60
		local row = crew[p]
		if inside and not row then
			crew[p] = {}
			p:SetAttribute("Aboard", true)
			S.net:Send(p, "deck-plan", plan())
		elseif row and not inside then
			if not S:Under() or S.fly.vx < 12 then
				crew[p] = nil
				p:SetAttribute("Aboard", nil)
				S.net:Send(p, "deck-left", {})
			elseif not row.fallen then
				row.fallen = now
				S.net:Send(p, "deck-fell", { back = 2.4 })
				S.Fell:Fire(p)
			end
		end
		if row and row.fallen and now - row.fallen > 2.4 then
			row.fallen = nil
			put(p, S.cabin.CFrame * aside(i))
		elseif inside and row then
			row.fallen = nil
			table.insert(balance, { at.X, at.Z })
		end
	end
	S:Push("people", S.rules.balance(balance, S.cfg.span, S.cfg.weight))
	return #balance
end
local function finish(crashed: boolean)
	S.over = true
	local f = S.fly
	local strip = S.rules.over(S.strips, f.x, f.side)
	local touch = if f.touch then table.clone(f.touch) else nil
	-- Where it came down counts, not how far it rolled.
	local reached = touch ~= nil and touch.name == S.last.name
	if touch then
		touch.grade = S.rules.grade(f.hardest, S.cfg)
	end
	local list = {}
	for _, l in S.cfg.loose do
		table.insert(list, { name = l.name, model = l.model, left = not gone[l.model] })
	end
	local notes, cost = {}, 0
	for _, note in S.notes do
		table.insert(notes, note.text)
		cost += note.cost
	end
	table.sort(notes)
	S.notes = {}
	local stars = S.rules.stars(touch, S:Whole(), reached)
	local report = {
		-- Whoever arrives keeps one.
		stars = if crashed then 0 else math.max(math.min(stars, 1), stars - cost),
		notes = notes,
		crashed = crashed,
		reached = reached,
		place = if touch and touch.name ~= "" then touch.name elseif strip then strip.name else "the middle of nowhere",
		sink = if touch then math.round(touch.sink) else 0,
		grade = if touch then touch.grade else "crash",
		whole = math.round(S:Whole() * 100),
		parts = list,
		share = math.floor(S:Progress()),
	}
	for p in crew do
		p:SetAttribute("Flights", ((p:GetAttribute("Flights") :: number?) or 0) + 1)
		p:SetAttribute("BestStars", math.max((p:GetAttribute("BestStars") :: number?) or 0, report.stars))
		S.net:Send(p, "deck-report", report)
	end
	S.Stopped:Fire(report)
	task.delay(S.rest, function()
		local people = S:Crew()
		-- The next flight goes somewhere else, a crash is flown again.
		S.flight += if report.stars > 0 then 1 else 0
		begin()
		for i, p in people do
			crew[p] = nil
			p:SetAttribute("Aboard", nil)
			put(p, S.home.CFrame * aside(i))
		end
		S.net:Send("all", "deck-home", {})
		S.Reset:Fire()
		publish()
	end)
end
-- The hose from the truck to the tank. It lies on the ground in between.
local function hose(from: Vector3, to: Vector3, ground: number)
	local yard = S.yard
	if not yard then
		return
	end
	local steps = 14
	local last = from
	for i = 1, steps do
		local t = i / steps
		local flat = from:Lerp(to, t)
		local high = if t < 0.5 then from.Y - ground else to.Y - ground
		-- It hangs at both ends and swings to the side where it lies.
		local lift = high * math.abs(2 * t - 1) ^ 3
		local swing = math.sin(t * math.pi) * 3
		local along = Vector3.new(to.X - from.X, 0, to.Z - from.Z)
		local side = if along.Magnitude > 0.1 then Vector3.new(-along.Z, 0, along.X).Unit * swing else Vector3.zero
		local at = Vector3.new(flat.X, ground + 0.25 + lift, flat.Z) + side
		local piece = Instance.new("Part")
		piece.Name, piece.Shape = "Hose", Enum.PartType.Cylinder
		piece.Anchored, piece.CanCollide, piece.CanTouch, piece.CanQuery = true, false, false, false
		piece.Color, piece.Material = Color3.fromHex("1d2124"), Enum.Material.SmoothPlastic
		piece.Size = Vector3.new((at - last).Magnitude + 0.2, 0.5, 0.5)
		piece.CFrame = CFrame.lookAt((at + last) / 2, at) * CFrame.Angles(0, math.pi / 2, 0)
		piece.Parent = yard
		last = at
	end
end
-- The leaf of the door is found by itself: the largest thin upright part beside the
-- spot of the door. What sits on it, handle, window and hinges, swings along. The frame
-- and a ladder stay. Without such a part the door is an open hatch.
local function hinge()
	local floor: BasePart = S.floor
	local door = floor.CFrame:PointToObjectSpace(S.door.Position)
	local function look(part: BasePart): (Vector3, Vector3)
		local at, half = floor.CFrame:ToObjectSpace(part.CFrame), part.Size / 2
		local r, u, l = at.RightVector * half.X, at.UpVector * half.Y, at.LookVector * half.Z
		return at.Position, Vector3.new(math.abs(r.X) + math.abs(u.X) + math.abs(l.X), math.abs(r.Y) + math.abs(u.Y) + math.abs(l.Y), math.abs(r.Z) + math.abs(u.Z) + math.abs(l.Z)) * 2
	end
	local taken = {}
	for _, row in S.cfg.checks do
		taken[row.part] = row.shut or nil
	end
	for _, row in S.cfg.loose do
		taken[row.model] = true
	end
	local best, middle, size, most = nil :: any, Vector3.zero, Vector3.zero, 0
	for name, list in S.pieces do
		if taken[name] then
			continue
		end
		for _, piece in list do
			local at, long = look(piece.part)
			if piece.clear < 1 and long.X < 0.9 and long.Y >= 4.5 and long.Z >= 2 and long.Z <= 6.5 and at.X * S.hand > 0 and math.abs(at.X - door.X) < 5 and math.abs(at.Z - door.Z) < 1.5 and long.Y * long.Z > most then
				best, middle, size, most = list, at, long, long.Y * long.Z
			end
		end
	end
	if not best then
		return
	end
	local leaf = { open = 0, parts = {}, hinge = CFrame.new(middle.X + S.hand * size.X / 2, middle.Y, middle.Z - size.Z / 2) }
	for _, piece in best do
		local off = look(piece.part) - middle
		if math.abs(off.X) < 1.2 and math.abs(off.Y) < size.Y / 2 - 0.2 and math.abs(off.Z) < size.Z / 2 - 0.05 then
			table.insert(leaf.parts, { part = piece.part, solid = piece.part.CanCollide, at = leaf.hinge:ToObjectSpace(floor.CFrame:ToObjectSpace(piece.part.CFrame)) })
		end
	end
	-- What stands in the opening behind it. A leaf on a shut wall is only a picture of a
	-- door, S.wall says which part of the map has to give way.
	local wall, most_ = {}, 0
	for name, list in S.pieces do
		for _, piece in list do
			local part, own = piece.part, false
			for _, row in leaf.parts do
				own = own or row.part == part
			end
			if own or piece.clear >= 1 or math.abs(look(part).X - middle.X) > 3 then
				continue
			end
			local hit = 0
			for i = -3, 3 do
				for k = -3, 3 do
					for out = -1.4, 1.4, 0.1 do
						local at = floor.CFrame * Vector3.new(middle.X + out, middle.Y + i / 3 * (size.Y / 2 - 0.5), middle.Z + k / 3 * (size.Z / 2 - 0.5))
						local inside, half = part.CFrame:PointToObjectSpace(at), part.Size / 2 + Vector3.one * 0.05
						if math.abs(inside.X) <= half.X and math.abs(inside.Y) <= half.Y and math.abs(inside.Z) <= half.Z then
							hit += 1
							break
						end
					end
				end
			end
			if hit > 0 then
				wall[name] = (wall[name] or 0) + hit / 49
			end
		end
	end
	for name, share in wall do
		if share > most_ and share > 0.12 then
			S.wall, most_ = name, share
		end
	end
	for _, row in leaf.parts do
		row.part:SetAttribute("Moves", true)
	end
	S.leaf = leaf
end
-- It stands open as long as the plane waits somewhere on the way, and swings shut
-- before it rolls.
local function swing(dt: number)
	local leaf = S.leaf
	if not leaf then
		return
	end
	local want = if S.halt and S.fly.phase == "parked" and S.fly.throttle < 0.05 then 1 else 0
	if leaf.open == want then
		return
	end
	leaf.open = if want > leaf.open then math.min(1, leaf.open + dt / 0.9) else math.max(0, leaf.open - dt / 0.6)
	local soft = leaf.open * leaf.open * (3 - 2 * leaf.open)
	local base = S.floor.CFrame * leaf.hinge * CFrame.Angles(0, math.rad(105) * S.hand * soft, 0)
	for _, row in leaf.parts do
		row.part.CFrame = base * row.at
		row.part.CanCollide = row.solid and leaf.open == 0
	end
end
-- A stop on the way: ground to stand on, a pump, a hose to carry over.
local function yard(on: boolean)
	if S.yard then
		S.yard:Destroy()
		S.yard = nil
	end
	if S.out then
		S.out.Enabled = on
	end
	for _, p in Players:GetPlayers() do
		p:SetAttribute("Hose", nil)
	end
	if not on then
		return
	end
	local folder = Instance.new("Folder")
	folder.Name = "Stop"
	S.yard = folder
	local base: CFrame = S.floor.CFrame * CFrame.new(0, S.floor.Size.Y / 2 - S.high, 0)
	local function part(name: string, size: Vector3, at: CFrame, solid: boolean): Part
		local b = Instance.new("Part")
		b.Name = name
		b.Anchored, b.CanCollide, b.CanTouch = true, solid, false
		b.Transparency = 1
		b.Size, b.CFrame = size, at
		b.Parent = folder
		return b
	end
	part("Ground", Vector3.new(260, 2, 260), base * CFrame.new(0, -1, 0), true)
	local door = S.door and S.floor.CFrame:PointToObjectSpace(S.door.Position) or Vector3.new(-6, 0, 0)
	S.foot = part("Foot", Vector3.new(3, 3, 3), base * CFrame.new(door.X + math.sign(door.X) * 5, 3, door.Z), false)
	S.zones:Prompt(S.foot, "Climb in", function(p: Player)
		put(p, S.cabin.CFrame * aside(#S:Crew()))
	end, 10, 0)
	if S.halt and S.halt.visit then
		folder.Parent = workspace
		return
	end
	local at = S.cfg.pumpAt
	S.pump = part("Pump", Vector3.new(3, 3, 3), base * CFrame.new(at[1], 3, at[3]) * CFrame.new(-math.sign(at[1]) * 5.5, 0, 0), false)
	if S.cfg.pump ~= "" then
		local model = S.models:Make(S.cfg.pump, {})
		model:PivotTo(base * CFrame.new(at[1], 0, at[3]))
		model.Parent = folder
	end
	S.zones:Prompt(S.pump, "Take the hose", function(p: Player)
		p:SetAttribute("Hose", true)
	end, 10, 0.3)
	if S.tank then
		local fill = part("Fill", Vector3.new(1, 1, 1), S.tank.CFrame, false)
		S.zones:Prompt(fill, "Fill the tank", function(p: Player)
			if not S.halt or S.halt.filling then
				return
			elseif not p:GetAttribute("Hose") then
				S.net:Send(p, "deck-tower", { text = "Take the hose from the truck first" })
				return
			end
			S.halt.filling = p
			hose(S.pump.Position, fill.Position, base.Position.Y)
		end, 14, 1)
	end
	folder.Parent = workspace
end
local function halt(strip: any)
	local f = S.fly
	f.phase, f.flown, f.touch, f.top = "parked", false, nil, 0
	f.vx, f.vy, f.throttle, f.flapsWanted, f.gearWanted, f.brake = 0, 0, 0, 0, 1, true
	f.spoilersWanted, f.reverse, f.auto.on, f.auto.thrust = 0, false, false, false
	for _, e in f.engines do
		e.on = false
	end
	S.halt = { name = strip.name, full = not strip.visit and f.fuel > 90, visit = strip.visit, since = os.clock() }
	if strip.visit then
		strip.done = true
		onward()
		S.net:Send("all", "deck-plan", plan())
	end
	if not S.halt.full then
		yard(true)
	end
	if not strip.visit then
		S.net:Send("all", "deck-tower", { text = "Down at " .. strip.name .. ". Fill her up!" })
	end
	S.Halted:Fire(strip.name)
end
--- At a visit: what whoever is on board has to do there, before the engines may run
--- again. Nil takes it back. Without anybody who asks it goes on after a while.
function S:Ask(title: string?, hint: string?, at: Vector3?)
	if S.halt and S.halt.visit then
		S.halt.ask = if title then { title = title, hint = hint or "", at = at } else nil
	end
end
--- At a visit: everything is done there, the engines may run. early: they may run
--- although something is left to do there, the pilot decides, the goal stays.
function S:Ready(early: boolean?)
	if S.halt then
		S.halt.may = true
		S.halt.full = S.halt.full or not early
	end
end
--- The place it stands at on the way, nil while it flies.
function S:Halt(): string?
	return S.halt and S.halt.name
end
local function pumping(dt: number)
	local h = S.halt
	if h and h.visit and not h.full and not h.ask and os.clock() - h.since > 6 then
		h.full = true
	end
	if h and h.filling and not h.full then
		S:Fuel(dt * 11)
		if S.fly.fuel >= 100 then
			h.full = true
			S.Filled:Fire(h.filling)
			for _, p in Players:GetPlayers() do
				p:SetAttribute("Hose", nil)
			end
			S.net:Send("all", "deck-tower", { text = "The tank is full. Everybody back on board!" })
		end
	end
	if S.halt and S.fly.phase ~= "parked" then
		S.halt = nil
		-- Nobody is left behind on the ground when it rolls.
		for i, p in S:Crew() do
			local root = rootOf(p)
			if root and S.floor.CFrame:PointToObjectSpace(root.Position).Y <= 0 then
				put(p, S.cabin.CFrame * aside(i))
			end
		end
		yard(false)
	end
end
-- At a stop the tank comes before everything that rattles on board.
function S:Refuels(p: Player): boolean
	local root = rootOf(p)
	if S.halt and S.halt.visit and S.halt.ask and not S.halt.full then
		-- Somebody waits at the door, what is broken waits until they are in.
		return true
	end
	return S.halt ~= nil and (not S.halt.full and not S.halt.visit or root ~= nil and S.floor.CFrame:PointToObjectSpace(root.Position).Y <= 0)
end
-- Around the plane at a stop: where the next step is for this person.
local function outside(p: Player, pilot: Player?): boolean
	local h = S.halt
	local root = rootOf(p)
	if not h or not root or not S.foot then
		return false
	end
	local on = S.floor.CFrame:PointToObjectSpace(root.Position).Y > 0
	local function say(title: string, hint: string, at: Vector3?)
		p:SetAttribute("Objective", title)
		p:SetAttribute("Hint", hint)
		p:SetAttribute("GoalAt", at)
	end
	if h.full then
		if on then
			return false
		end
		say("Back on board", if h.visit then "" else "The tank is full", S.foot.Position)
	elseif h.visit then
		if h.ask then
			say(h.ask.title, h.ask.hint, h.ask.at)
		else
			say("Down at " .. h.name, "", nil)
		end
	elseif h.filling then
		say("Filling up", `{math.floor(S.fly.fuel)} of 100`, nil)
	elseif on then
		say("Fuel stop", if p == pilot then "Stand up and climb out" else "Climb out", if S.door then S.door.Position else nil)
	elseif p:GetAttribute("Hose") then
		say("Bring the hose to the wing", "Hold the button at the tank", if S.tank then S.tank.Position else nil)
	else
		say("Take the hose", "It hangs on the truck", S.pump.Position)
	end
	return true
end
local function next_(): any
	return if S.fly.phase == "parked" and not S.halt then S.cfg.checks[S.checked + 1] else nil
end
function S:Check(p: Player, index: number): boolean
	local row = S.cfg.checks[index]
	if not row or index ~= S.checked + 1 or S.fly.phase ~= "parked" then
		return false
	end
	S.checked = index
	for i, other in S.cfg.buttons do
		S.flags[i] = S.flags[i] or other.check == index
	end
	for i, prompt in S.prompts do
		prompt.Enabled = i == S.checked + 1
	end
	if row.shut then
		show(row.part, true)
	end
	S.Checked:Fire(p, index)
	return true
end
local function guide()
	local check = next_()
	local pilot = S:Pilot()
	local title, hint = S.rules.advice(S.fly, S.strips, S.cfg)
	-- A knock that tips it for a moment takes nobody away from their work.
	S.tipped = if math.abs(S.fly.roll) < 30 then nil else S.tipped or os.clock()
	local steady = S.tipped == nil or os.clock() - S.tipped < 4
	for _, p in Players:GetPlayers() do
		-- A story leads to the plane itself, and whoever waits in the lobby is not meant.
		if p:GetAttribute("Told") or S.story and not p:GetAttribute("InStory") then
			continue
		elseif S.over then
			p:SetAttribute("Objective", "On the ground again")
			p:SetAttribute("Hint", "See what came home")
			p:SetAttribute("GoalAt", nil)
		elseif crew[p] and outside(p, pilot) then
			continue
		elseif crew[p] and check and (check.spot ~= "" or p == pilot) then
			p:SetAttribute("Objective", check.name)
			p:SetAttribute("Hint", check["do"])
			p:SetAttribute("GoalAt", if S.at[check.spot] then S.at[check.spot].Position else nil)
		elseif p == pilot then
			p:SetAttribute("Objective", title)
			p:SetAttribute("Hint", hint)
			p:SetAttribute("GoalAt", nil)
		elseif not crew[p] then
			p:SetAttribute("Objective", "Get on board")
			p:SetAttribute("Hint", if S:Under() then "They are already in the air, drop in" else "Use the steps into " .. S.cfg.name)
			p:SetAttribute("GoalAt", if S.board then S.board.Position else S.cabin.Position)
		elseif not pilot and #S:Crew() == 1 and S:Busy(p) and S:Under() and S.rules.calm(S.fly, S.strips, S.goal.at, steady) then
			-- Alone on board: what is broken comes first, the wheel after that.
			continue
		elseif not pilot and S.fly.auto.on and not S:Busy(p) then
			p:SetAttribute("Objective", "The autopilot flies")
			p:SetAttribute("Hint", "Somebody has to land it, the seat in the nose is free")
			p:SetAttribute("GoalAt", S.wheel.Position)
		elseif not pilot then
			p:SetAttribute("Objective", if S:Under() then "Nobody is flying!" else "Take the wheel")
			p:SetAttribute("Hint", "The seat in the nose is free")
			p:SetAttribute("GoalAt", S.wheel.Position)
		elseif not S:Busy(p) then
			p:SetAttribute("Objective", if S:Under() then "Keep " .. S.cfg.name .. " together" else "Hold on")
			p:SetAttribute("Hint", if S:Under() then "Run to whatever breaks" else pilot.DisplayName .. " starts the engines")
			p:SetAttribute("GoalAt", nil)
		end
	end
end
local known = { check = true, engine = true, throttle = true, flaps = true, gear = true, brake = true, spoilers = true, reverse = true } :: { [string]: boolean }
local wants: { [string]: (any, number) -> boolean } = {
	engine = function(f: any, value: number): boolean
		local e = f.engines[value]
		-- First the checklist, first the fuel.
		if not e or e.broken or S.checked < #S.cfg.checks or S.halt and not S.halt.full and not S.halt.may then
			return false
		end
		e.on = not e.on
		return true
	end,
	throttle = function(f: any, value: number): boolean
		-- A hand on the levers takes them over.
		f.throttle, f.auto.thrust = math.clamp(value, 0, 1), false
		return true
	end,
	flaps = function(f: any, value: number): boolean
		f.flapsWanted = math.clamp(math.round(value * 2) / 2, 0, 1)
		return true
	end,
	gear = function(f: any, value: number): boolean
		-- Wheels do not fold under a plane that stands on them.
		if f.ground and value < 0.5 then
			return false
		end
		f.gearWanted = if value >= 0.5 then 1 else 0
		return true
	end,
	brake = function(f: any, value: number): boolean
		f.brake = value >= 0.5
		return true
	end,
	spoilers = function(f: any, value: number): boolean
		f.spoilersWanted = math.clamp(math.round(value * 2) / 2, 0, 1)
		return true
	end,
	reverse = function(f: any, value: number): boolean
		local on = value >= 0.5
		if on and (not f.ground or f.vx < 24) then
			return false
		end
		f.reverse, f.throttle = on, if on then 0.8 else 0
		return true
	end,
}
local function drive(p: Player, d: any): boolean
	if not known[d.what] or S:Pilot() ~= p or S.over or S.jammed[d.what] then
		return false
	end
	if d.what == "check" then
		local row = S.cfg.checks[d.value]
		local ok = row ~= nil and row.spot == "" and S:Check(p, d.value)
		publish()
		return ok
	end
	local done = wants[d.what](S.fly, d.value)
	if done then
		S.Moved:Fire(p, d.what, d.value)
		publish()
	end
	return done
end
-- Keys, switches and knobs of the cockpit. Whoever presses one that cannot do
-- anything now hears why.
local function tell(p: Player, text: string)
	S.net:Send(p, "deck-no", { text = text })
end
local function all(topic: string, d: any)
	for p in crew do
		S.net:Send(p, topic, d)
	end
end
local function auto(what: string, way: number): (boolean, string?)
	local f = S.fly
	local a = f.auto
	if what == "auto" then
		if a.on then
			a.on = false
			return true, nil
		end
		local no = S.rules.refuse(f, S.cfg)
		if no then
			return false, no
		end
		a.on = true
		a.height = math.clamp(math.round(math.max(80, f.y + f.vy * 2) / 20) * 20, 60, S.cfg.ceiling)
		a.heading = math.round(f.heading / 2) * 2
	elseif what == "thrust" then
		if f.ground then
			return false, "Only in the air, on the ground your hand has the throttle"
		end
		a.thrust = not a.thrust
		a.speed = S.rules.told("speed", f.vx, 0, S.cfg)
	elseif what == "route" then
		a.route = not a.route
		a.heading = math.round(f.heading / 2) * 2
	else
		if what == "heading" then
			a.heading = S.rules.told(what, if a.route then f.heading else a.heading, way, S.cfg)
			a.route = false
		else
			a[what] = S.rules.told(what, if a[what] == 0 then (if what == "height" then f.y else f.vx) else a[what], way, S.cfg)
		end
	end
	return true, nil
end
local function button(p: Player, d: any): boolean
	local row = S.cfg.buttons[d.index]
	if not row or S:Pilot() ~= p or S.over then
		return false
	end
	local f = S.fly
	local ok, why = true, nil :: string?
	if row.check > S.checked and S.cfg.checks[row.check] and f.phase == "parked" and not S.halt then
		if row.check ~= S.checked + 1 then
			tell(p, "First: " .. S.cfg.checks[S.checked + 1].name)
			return false
		end
		ok = S:Check(p, row.check)
		S.flags[d.index] = ok
	elseif row.does == "system" or row.does == "lamp" or row.does == "wipers" or row.does == "sign" then
		S.flags[d.index] = not S.flags[d.index]
	elseif row.does == "engine" then
		ok = wants.engine(f, row.index)
		if not ok then
			local broken = f.engines[row.index] and f.engines[row.index].broken
			local check = S.cfg.checks[S.checked + 1]
			why = if broken then "This engine is broken" elseif check then "First: " .. check.name else "First the fuel"
		end
	elseif row.does == "fire" then
		local e = f.engines[row.index]
		ok = e ~= nil and e.on
		if ok then
			e.on = false
		else
			why = "This engine is already off"
		end
	elseif row.does == "reverse" then
		ok = wants.reverse(f, if f.reverse then 0 else 1)
		why = if ok then nil else "Only on the runway while it still rolls fast"
	elseif row.does == "call" then
		local belts = false
		for i, other in S.cfg.buttons do
			belts = belts or other.does == "sign" and S.flags[i]
		end
		S.net:Send(p, "deck-cabin", { text = S.rules.cabin(f, belts) })
	elseif row.does == "tower" then
		S.net:Send(p, "deck-tower", { text = S.rules.ground(f, S.strips) })
	elseif row.does ~= "quiet" and row.does ~= "test" then
		ok, why = auto(row.does, if d.way < 0 then -1 else 1)
	end
	if why then
		tell(p, why)
	end
	if ok then
		if row.does == "sign" then
			all("deck-chime", { on = S.flags[d.index] })
		end
		S.Pressed:Fire(p, row, S.flags[d.index])
		publish()
	end
	return ok
end
-- A lever that does not move until somebody has freed it.
function S:Jam(what: string, on: boolean)
	S.jammed[what] = if on then true else nil
	S.fly.stuck = S.jammed.gear == true and S.fly.gearWanted < 1
end

function S:Init(cfg: any, ctx: any)
	S.notes = {}
	S.cfg = setmetatable({ gravity = 32 }, { __index = cfg })
	S.rules = ctx.shared["vehicle/deck"]
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.touch = ctx.systems["world/touch"]
	S.world = ctx.world
	S.story = ctx.systems["story/chapters"] ~= nil
	S.rest = 12
	S.flight = 0
	S.jammed, S.pieces, S.prompts, S.at = {}, {}, {}, {}
	S.also = {}
	S.models = ctx.systems["world/models"]
	local signal = ctx.shared["core/signal"]
	for _, name in { "Lifted", "Touched", "Stopped", "Reset", "Fell", "Lost", "Moved", "Checked", "Halted", "Filled", "Pressed" } do
		S[name] = signal.new()
	end
	begin()
	S.net:Bind("deck", { what = { kind = "string", max = 12 }, value = { kind = "number", min = 0, max = 12 } }, drive)
	S.net:Bind("deck-press", { index = { kind = "number", min = 1, max = 64 }, way = { kind = "number", min = -1, max = 1 } }, button)
	S.net:Bind("deck-late", {}, function(p: Player)
		if crew[p] then
			S.net:Send(p, "deck-plan", plan())
			S.net:Send(p, "deck-state", state())
		end
		return true
	end)
	S.net:Bind("stick", { x = { kind = "number", min = -1, max = 1 }, y = { kind = "number", min = -1, max = 1 } }, function(p, d)
		if S:Pilot() ~= p then
			return false
		end
		stick.x, stick.y = d.x, d.y
		if S.fly.auto.on and math.max(math.abs(d.x), math.abs(d.y)) > 0.5 then
			-- Whoever takes the wheel flies himself.
			S.fly.auto.on = false
			S.net:Send(p, "deck-off", { text = "Autopilot off: you fly" })
		end
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		crew[p] = nil
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local function spot(name: string): BasePart
		return assert(map:FindFirstChild("Spot_" .. name, true), "vehicle/deck needs the spot " .. name) :: BasePart
	end
	local deck = map:WaitForChild(S.cfg.deck)
	S.floor = deck:WaitForChild("Floor")
	S.home, S.board, S.cabin, S.wheel = spot(S.cfg.home), if S.cfg.board ~= "" then spot(S.cfg.board) else nil, spot(S.cfg.cabin), spot(S.cfg.wheel)
	S.door, S.tank = if S.cfg.door ~= "" then spot(S.cfg.door) else nil, if S.cfg.tank ~= "" then spot(S.cfg.tank) else nil
	-- Places on the way lie on the side of the door.
	S.hand = if S.door and S.floor.CFrame:PointToObjectSpace(S.door.Position).X > 0 then 1 else -1
	for _, strip in S.strips do
		strip.hand = S.hand
	end
	S.high = 2
	for _, room in S.world.rooms do
		if room.id == S.cfg.deck then
			S.high = math.max(2, room.area.height)
			for i, placed in room.area.set or {} do
				for _, part in deck:GetChildren() do
					if part:IsA("BasePart") and part.Name:match("^Set" .. (i - 1) .. "_") then
						S.pieces[placed.model] = S.pieces[placed.model] or {}
						table.insert(S.pieces[placed.model], { part = part, clear = part.Transparency, solid = part.CanCollide })
					end
				end
			end
		end
	end
	for _, l in S.cfg.loose do
		assert(S.pieces[l.model], "vehicle/deck cannot find the loose part " .. l.model)
	end
	-- What turns, slides, tears off or comes and goes takes its surface along.
	local moving = { S.cfg.spin, S.cfg.wheels }
	for _, list in { S.cfg.moves, S.cfg.loose, S.cfg.checks } :: { any } do
		for _, row in list do
			table.insert(moving, row.part or row.model or "")
		end
	end
	for _, name in moving do
		S:Moves(name)
	end
	for name in S.also do
		S:Moves(name)
	end
	for _, row in S.cfg.aside do
		local place = map:WaitForChild(row.area)
		for _, room in S.world.rooms do
			for i, placed in if room.id == row.area then room.area.set or {} else {} do
				for _, part in if placed.model == row.part then place:GetChildren() else {} do
					if part.Name:match("^Set" .. (i - 1) .. "_P") then
						part:SetAttribute("Moves", true)
					end
				end
			end
		end
	end
	local seat = Instance.new("Seat")
	seat.Name = "PilotSeat"
	seat.Size = Vector3.new(2, 0.6, 2)
	-- Spots are three studs above the ground, a seat is as high as a knee.
	seat.CFrame = S.wheel.CFrame * CFrame.new(0, -1.4, 0)
	seat.Transparency = 1
	seat.Anchored, seat.CanCollide = true, false
	seat.CanTouch = false
	seat.Parent = deck
	S.seat = seat
	local take
	take = S.zones:Prompt(S.wheel, "Take the wheel", function(p: Player)
		local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
		if h and not seat.Occupant then
			seat:Sit(h)
			S.net:Send(p, "deck-plan", plan())
		end
	end, 9, 0)
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		take.Enabled = seat.Occupant == nil
		stick.x, stick.y = 0, 0
		publish()
	end)
	if S.board then
		S.zones:Prompt(S.board, "Get on board", function(p: Player)
			put(p, S.cabin.CFrame * aside(#S:Crew() + 1))
		end, 10, 0)
	end
	for i, row in S.cfg.checks do
		if row.shut then
			assert(S.pieces[row.part], "vehicle/deck cannot find the part " .. row.part)
		end
		if row.spot ~= "" then
			S.at[row.spot] = spot(row.spot)
			S.prompts[i] = S.zones:Prompt(S.at[row.spot], row["do"], function(p: Player)
				S:Check(p, i)
			end, 9, 0.4)
		end
	end
	if S.door then
		hinge()
		S.out = S.zones:Prompt(S.door, "Climb out", function(p: Player)
			if S.foot and S.yard then
				put(p, S.foot.CFrame * aside(#S:Crew()))
			end
		end, 9, 0)
		S.out.Enabled = false
	end
	local function ready()
		yard(false)
		for i, prompt in S.prompts do
			prompt.Enabled = i == 1
		end
		for i, row in S.cfg.checks do
			if row.shut then
				show(row.part, false)
				if S.prompts[i] then
					-- It stands open and is not to be seen, so the button goes to its frame.
					S.touch:Seat(S.prompts[i], S.at[row.spot])
				end
			end
		end
	end
	ready()
	S.Reset:Connect(ready)
	if S.cfg.aloft > 0 or S.cfg.visit ~= "" then
		-- Whoever joins while it flies stands on board at once.
		local function drop(p: Player)
			task.defer(function()
				if not S.story and (S.fly.phase == "flying" or S.stood or S.halt) and not S.over and not crew[p] then
					put(p, S.cabin.CFrame * aside(table.find(Players:GetPlayers(), p) or 1))
				end
			end)
		end
		local function meet(p: Player)
			p.CharacterAdded:Connect(function()
				drop(p)
			end)
			if p.Character then
				drop(p)
			end
		end
		Players.PlayerAdded:Connect(meet)
		for _, p in Players:GetPlayers() do
			meet(p)
		end
	end
	local passed, sent, led = 0, 0, 0
	local told = false
	while true do
		task.wait(tick)
		passed += tick
		if passed - led >= 0.25 then
			led = passed
			count(os.clock())
			guide()
		end
		swing(tick)
		if S.over then
			continue
		end
		if S.waits then
			-- Without anybody on board it hangs in the air and waits.
			if #S:Crew() == 0 then
				continue
			end
			S.waits, S.flew = false, true
			if S.stood then
				local strip = S.stood
				S.stood = nil
				halt(strip)
				continue
			end
			S.net:Send("all", "deck-up", {})
			S.Lifted:Fire(S:Crew())
		end
		local f = S.fly
		local pilot = S:Pilot() ~= nil
		local lone = not pilot and #S:Crew() == 1
		pumping(tick)
		-- Easy, medium or hard, chosen in the lobby.
		local hard = S.rules.hard(ReplicatedStorage:WaitForChild("Trendforge"):GetAttribute("Level"))
		S:Push("gust", if f.phase == "flying" then S.rules.gust(S.cfg.rough, S:Progress(), passed, hard) else nil)
		S:Push("air", if f.phase == "flying" then S.rules.air(passed, f.vx) else nil)
		if f.auto.on then
			local off = S.rules.release(f)
			if off then
				f.auto.on = false
				if off ~= "" then
					all("deck-off", { text = off })
				end
			end
		end
		local total = S.rules.sum(effects)
		S.pull, S.dark = total.roll, total.dark
		local event = S.rules.step(f, tick, {
			x = stick.x, y = stick.y, pilot = pilot, assist = if pilot then S.cfg.assist elseif lone then S.cfg.alone else 0,
		}, total, S.strips, S.cfg)
		if event == "lifted" then
			told = false
			S.net:Send("all", "deck-up", {})
			S.Lifted:Fire(S:Crew())
		elseif event == "hopped" then
			S.net:Send("all", "deck-touch", { grade = "soft", jolt = 5, sink = 1, kind = "runway", name = "" })
		elseif event == "touched" then
			local touch = f.touch
			if touch.grade == "hard" then
				shake(2)
			elseif touch.grade == "firm" then
				shake(1)
			end
			S.net:Send("all", "deck-touch", touch)
			S.net:Send("all", "deck-plan", plan())
			S.Touched:Fire(touch)
		elseif event == "stopped" then
			local strip = S.rules.over(S.strips, f.x, f.side)
			if strip and strip.stop then
				halt(strip)
			else
				finish(false)
			end
		elseif event == "crashed" then
			shake(99)
			S.net:Send("all", "deck-touch", f.touch)
			finish(true)
		end
		if f.phase == "flying" and S.rules.again(S.strips, f.x, 3600) then
			S.net:Send("all", "deck-plan", plan())
			S.net:Send("all", "deck-tower", { text = "Missed it! Come around, " .. S.goal.name .. " again" })
		end
		if not told and S:Under() and S.goal.at - f.x < 3600 then
			told = true
			if S.goal == S.last and S.goal.name ~= S.goalInfo.name then
				S.goal.name = S.goalInfo.name
				S.net:Send("all", "deck-plan", plan())
			end
			local words = if S.goal == S.last then S.goalInfo.say else S.goal.say
			if words ~= "" then
				S.net:Send("all", "deck-tower", { text = words })
			end
		end
		if passed - sent >= 0.1 then
			sent = passed
			if S:Under() or #S:Crew() > 0 then
				publish()
			end
		end
	end
end
return S
