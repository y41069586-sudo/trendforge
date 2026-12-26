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
	return math.clamp(S.fly.x / S.goal.at * 100, 0, 100)
end
function S:Push(key: string, effect: any?)
	effects[key] = effect
end
-- Something hits it from one side, everybody feels that at once.
function S:Kick(degrees: number)
	local f = S.fly
	if f.phase == "flying" and f.y > 25 then
		f.roll = math.clamp(f.roll + degrees, -48, 48)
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

local function begin()
	local n = #S.cfg.goals
	local goal = S.cfg.goals[S.flight % n + 1]
	S.goalInfo = goal
	S.goal = { name = goal.name, kind = goal.kind, at = S.cfg.distance, length = goal.length, width = goal.width }
	S.strips = { { name = "the airfield", kind = "runway", at = -200, length = 1500, width = 70 } }
	for _, s in S.cfg.strips do
		table.insert(S.strips, { name = s.name, kind = s.kind, at = S.cfg.distance * s.from / 100, length = s.length, width = s.width })
	end
	table.insert(S.strips, S.goal)
	S.fly = S.rules.new(S.cfg.engines)
	S.over = false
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
		local inside = math.abs(at.X) < floor.Size.X / 2 + 4 and math.abs(at.Z) < floor.Size.Z / 2 + 6 and at.Y > -2 and at.Y < 60
		local row = crew[p]
		if inside and not row then
			crew[p] = {}
			p:SetAttribute("Aboard", true)
			S.net:Send(p, "deck-plan", plan())
		elseif row and not inside then
			if not S:Under() or S.fly.vx < 12 then
				crew[p] = nil
				p:SetAttribute("Aboard", nil)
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
	local reached = touch ~= nil and touch.name == S.goal.name
	if touch then
		touch.grade = S.rules.grade(f.hardest, S.cfg)
	end
	local list = {}
	for _, l in S.cfg.loose do
		table.insert(list, { name = l.name, model = l.model, left = not gone[l.model] })
	end
	local report = {
		stars = if crashed then 0 else S.rules.stars(touch, S:Whole(), reached),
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
local function guide()
	local pilot = S:Pilot()
	local title, hint = S.rules.advice(S.fly, S.strips, S.cfg)
	for _, p in Players:GetPlayers() do
		if S.over then
			p:SetAttribute("Objective", "Down again")
			p:SetAttribute("Hint", "")
			p:SetAttribute("GoalAt", nil)
		elseif p == pilot then
			p:SetAttribute("Objective", title)
			p:SetAttribute("Hint", hint)
			p:SetAttribute("GoalAt", nil)
		elseif not crew[p] then
			p:SetAttribute("Objective", "Get on board")
			p:SetAttribute("Hint", if S:Under() then "They are already in the air, drop in" else "Use the steps into " .. S.cfg.name)
			p:SetAttribute("GoalAt", S.board.Position)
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
local known = { engine = true, throttle = true, flaps = true, gear = true, brake = true } :: { [string]: boolean }
local wants: { [string]: (any, number) -> boolean } = {
	engine = function(f: any, value: number): boolean
		local e = f.engines[value]
		if not e or e.broken then
			return false
		end
		e.on = not e.on
		return true
	end,
	throttle = function(f: any, value: number): boolean
		f.throttle = math.clamp(value, 0, 1)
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
}
local function drive(p: Player, d: any): boolean
	if not known[d.what] or S:Pilot() ~= p or S.over or S.jammed[d.what] then
		return false
	end
	local done = wants[d.what](S.fly, d.value)
	if done then
		S.Moved:Fire(p, d.what, d.value)
		publish()
	end
	return done
end
-- A lever that does not move until somebody has freed it.
function S:Jam(what: string, on: boolean)
	S.jammed[what] = if on then true else nil
end

function S:Init(cfg: any, ctx: any)
	S.cfg = setmetatable({ gravity = 32 }, { __index = cfg })
	S.rules = ctx.shared["vehicle/deck"]
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.world = ctx.world
	S.rest = 12
	S.flight = 0
	S.jammed, S.pieces = {}, {}
	local signal = ctx.shared["core/signal"]
	for _, name in { "Lifted", "Touched", "Stopped", "Reset", "Fell", "Lost", "Moved" } do
		S[name] = signal.new()
	end
	begin()
	S.net:Bind("deck", { what = { kind = "string", max = 12 }, value = { kind = "number", min = 0, max = 12 } }, drive)
	S.net:Bind("stick", { x = { kind = "number", min = -1, max = 1 }, y = { kind = "number", min = -1, max = 1 } }, function(p, d)
		if S:Pilot() ~= p then
			return false
		end
		stick.x, stick.y = d.x, d.y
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
	S.home, S.board, S.cabin, S.wheel = spot(S.cfg.home), spot(S.cfg.board), spot(S.cfg.cabin), spot(S.cfg.wheel)
	for _, room in S.world.rooms do
		if room.id == S.cfg.deck then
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
	S.zones:Prompt(S.board, "Get on board", function(p: Player)
		put(p, S.cabin.CFrame * aside(#S:Crew() + 1))
	end, 10, 0)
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
		if S.over then
			continue
		end
		local f = S.fly
		local pilot = S:Pilot() ~= nil
		local lone = not pilot and #S:Crew() == 1
		S:Push("gust", if f.phase == "flying" then S.rules.gust(S.cfg.rough, S:Progress(), passed) else nil)
		local event = S.rules.step(f, tick, {
			x = stick.x, y = stick.y, pilot = pilot, assist = if pilot then S.cfg.assist elseif lone then S.cfg.alone else 0,
		}, S.rules.sum(effects), S.strips, S.cfg)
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
			S.Touched:Fire(touch)
		elseif event == "stopped" then
			finish(false)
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
			if S.goalInfo.say ~= "" then
				S.net:Send("all", "deck-tower", { text = S.goalInfo.say })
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
