--!strict
-- Whole flights in a plane people walk around in, the way players would do it.
--   lune run scripts/check-flight.luau <game.rbxlx>
-- Three fly and mend, one flies alone and leaves the wheel for whatever breaks,
-- and three do nothing about it. The first two have to come down in one piece, the
-- last one shows what mending is worth. Somebody also tries to reach the levers
-- without sitting at them.
--   ... <game.rbxlx> film <folder> <from-to,from-to> <1|2>
-- writes ten pictures for every second between, as the pilot (1) or somebody of the
-- crew (2) sees them, for scripts/frame.mjs. A sixth word "phone" behind the seed
-- shows it on a small screen with thumbs.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local crews = require("./crew")
local film = process.args[2] == "film"
local r = emulator.roblox
local dt = if film then 0.1 else 0.25

-- Follows one player with their own screen and camera.
local function camera(world: any, viewer: any)
	local V, flat = r.Vector3, r.Vector3.new(1, 0, 1)
	local client = require("./client").attach(world, viewer)
	local reader = require("./reader")(world, emulator)
	local eyes = require("./eye")
	local folder, parts, last = process.args[3], {}, 0
	local size = if process.args[7] == "phone" then r.Vector2.new(844, 390) else r.Vector2.new(1280, 720)
	client.rects(size.X, size.Y)
	for from, to in process.args[4]:gmatch("([%d%.]+)%-([%d%.]+)") do
		table.insert(parts, { tonumber(from) :: number, tonumber(to) :: number })
		last = math.max(last, tonumber(to) :: number)
	end
	local function at(who: any): any
		return who.Character.PrimaryPart.Position
	end
	local move, run = world.move, world.run
	local looks: { [any]: any } = {}
	local ahead, step, was = V.new(0, 0, -1), 0, at(viewer)
	world.move = function(who: any, to: any): any
		local gap = (to.Position - at(who)) * flat
		if gap.Magnitude > 4 then
			return move(who, to)
		end
		local look = looks[who] or V.new(0, 0, -1)
		if gap.Magnitude > 0.05 then
			look = look:Lerp(gap.Unit, 0.5)
			look = if look.Magnitude < 0.1 then gap.Unit else look.Unit
			looks[who] = look
		end
		return move(who, r.CFrame.lookAt(to.Position, to.Position + look))
	end
	world.run = function(seconds: number)
		while seconds > 0.001 do
			local part = math.min(seconds, 0.1)
			run(part)
			seconds -= part
			local walked = ((at(viewer) - was) * flat).Magnitude
			was = at(viewer)
			step += if walked < 4 then walked * 0.55 else 0
			ahead = ahead:Lerp(looks[viewer] or ahead, 0.12)
			local eye = world.workspace.CurrentCamera
			local frame, fov = eye.CFrame, eye.FieldOfView
			if eye.CameraType ~= r.Enum.CameraType.Scriptable then
				frame, fov = eyes.follow(world, viewer, r, viewer:GetAttribute("StartZoom") or 0, ahead).frame, 70
				-- What the game does to the camera comes on top, as in Roblox.
				frame *= r.CFrame.Angles(0, 0, client.system("vehicle/deck").lean or 0)
			end
			for _, wanted in parts do
				if world.now >= wanted[1] and world.now < wanted[2] then
					reader.write(string.format("%s/%05d.json", folder, math.round(world.now * 10)), {
						client = client, wide = size.X, tall = size.Y, frame = frame, fov = fov, ahead = ahead, first = false, film = true,
						strides = { if walked > 0.3 then math.sin(step) * 0.7 else 0 },
					})
					break
				end
			end
			if world.now > last then
				process.exit(0)
			end
		end
	end
end

local function flight(people: number, mend: boolean): any
	-- What breaks and when is luck. The same luck every time, or a good game fails now and then.
	math.randomseed(tonumber(process.args[6]) or 7)
	local world = emulator.open(process.args[1])
	world.boot()
	local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
	local crew = assert(crews(world, r), "no plane in this game")
	local deck, troubles = crew.deck, world.system("core/troubles")
	local all = {}
	for i = 1, people do
		all[i] = world.join(spawn + r.Vector3.new(i * 3, 0, 0))
	end
	if film then
		camera(world, all[tonumber(process.args[5]) or 1])
	end
	local function say(what: string)
		if film then
			print(math.floor(world.now * 10) / 10, what)
		end
	end
	world.run(1)
	local out = { seconds = 0, high = 0, lost = 0, mended = 0, broke = 0, aboard = 0, worst = 0, keys = 0, hands = 0, seen = {} :: { [string]: number } }
	local report: any = nil
	deck.Stopped:Connect(function(x)
		report = x
		say(`down, {x.stars} stars, {x.whole}%`)
	end)
	deck.Lifted:Connect(function()
		say("up")
	end)
	deck.Touched:Connect(function(t)
		say("touches " .. t.grade)
	end)
	deck.Lost:Connect(function(name)
		say("loses " .. name)
		out.lost += 1
	end)
	if troubles then
		troubles.Began:Connect(function(t)
			out.broke += 1
			say(`{t.kind.id} at {t.spot}`)
			out.seen[t.kind.id] = (out.seen[t.kind.id] or 0) + 1
		end)
		troubles.Fixed:Connect(function(p, t)
			say(`{p.Name} mends {t.kind.id} at {t.spot}`)
			out.mended += 1
		end)
	end
	-- Everybody walks to the plane and gets on by the prompt.
	while world.now < 60 do
		local on = 0
		for _, p in all do
			if deck:Aboard(p) then
				on += 1
			else
				crew.help(p, dt)
			end
		end
		world.run(dt)
		if on == people then
			break
		end
	end
	out.aboard = world.now
	assert(#deck:Crew() == people, "Only " .. #deck:Crew() .. " of " .. people .. " get on board")
	local pilot = all[1]
	while not deck:Pilot() and world.now < 90 do
		crew.help(pilot, dt)
		world.run(dt)
	end
	assert(deck:Pilot() == pilot, "Nobody can take the wheel")
	if people > 1 then
		-- In a flight that began in the air the engines run already, then nobody else stops them.
		local was = deck.fly.engines[1].on
		world.tell(all[2], "deck", { what = "engine", value = 1 })
		world.tell(all[2], "stick", { x = 1, y = 1 })
		world.run(0.2)
		assert(deck.fly.engines[1].on == was, "Somebody without the wheel switches an engine")
		if #deck.cfg.buttons > 0 then
			local before = serde.encode("json", deck.flags)
			for i in deck.cfg.buttons do
				world.tell(all[2], "deck-press", { index = i, way = 1 })
				world.run(0.1)
			end
			assert(serde.encode("json", deck.flags) == before, "Somebody without the wheel presses buttons")
		end
	end
	-- Up there every key gets pressed once and once more, then nobody holds the wheel.
	local function keys()
		local f, row = deck.fly, {}
		local function press(i: number, way: number?)
			world.tell(pilot, "deck-press", { index = i, way = way or 1 })
			world.run(0.12)
		end
		for i, b in deck.cfg.buttons do
			row[b.does] = row[b.does] or i
			if b.does ~= "fire" and b.does ~= "engine" and b.does ~= "auto" then
				local was = deck.flags[i]
				press(i)
				press(i, -1)
				assert(deck.flags[i] == was, `The button {b.name} does not go back`)
				out.keys += 1
			end
		end
		if row.reverse then
			assert(not f.reverse, "The engines push backwards in the air")
		end
		if not row.auto then
			return
		end
		world.tell(pilot, "stick", { x = 0, y = 0 })
		world.run(1)
		if f.auto.on then
			-- Somebody alone had it hold the plane while mending.
			press(row.auto)
			assert(not f.auto.on, "The autopilot does not switch off")
		end
		press(row.auto)
		assert(f.auto.on, "The autopilot does not switch on")
		if row.thrust and not f.auto.thrust then
			press(row.thrust)
		end
		local broke = out.broke
		for _ = 1, 40 do
			world.run(dt)
			if out.broke > broke or not f.auto.on or f.phase ~= "flying" then
				break
			end
			out.hands += dt
		end
		assert(out.broke > broke or f.auto.on and math.abs(f.y - f.auto.height) < 30 and math.abs(f.roll) < 30, `The autopilot does not hold the plane: height {f.y} of {f.auto.height}, roll {f.roll}`)
		world.tell(pilot, "stick", { x = 0.8, y = 0 })
		world.run(0.2)
		assert(not f.auto.on, "The autopilot does not let go when the pilot takes the wheel")
		if f.auto.thrust and row.thrust then
			press(row.thrust)
		end
	end
	for _, strip in deck.cfg.strips do
		assert(not deck.wall or not (strip.visit or strip.stop), `The door leads nowhere: {deck.wall} closes the opening behind its leaf. Leave the wall out there, inside and outside, and put a window somewhere else`)
	end
	local began = world.now
	-- What happens at a place on the way takes its time on the ground.
	local longest = 420
	for _, strip in deck.cfg.strips do
		longest += if strip.visit then 120 else 0
	end
	local stood = 0
	while not report and world.now - began < longest do
		for i, p in all do
			if i == 1 then
				crew.pilot(p, dt, people == 1, mend)
			elseif mend then
				crew.help(p, dt)
			end
		end
		if people == 1 and mend and out.keys == 0 and #deck.cfg.buttons > 0 and deck.fly.phase == "flying" and deck.fly.y > 120 and deck:Progress() > 12 and deck:Pilot() == pilot then
			keys()
		end
		out.high = math.max(out.high, deck.fly.y)
		out.worst = math.max(out.worst, math.abs(deck.fly.roll))
		stood = if deck.halt and deck.fly.throttle < 0.05 then stood + dt else 0
		-- Nobody climbs through a door that is shut.
		assert(not deck.leaf or stood < 3 or deck.leaf.open == 1, "The plane stands on the way and its door stays shut")
		assert(not deck.leaf or deck.fly.phase ~= "flying" or deck.leaf.open == 0, "The plane flies with an open door")
		world.run(dt)
		assert(#world.errors == 0, tostring(world.errors[1]))
		-- Whoever waits at the door comes first. What is broken as well does not pull
		-- the arrow back and forth.
		local halt = deck.halt
		if halt and halt.visit and halt.ask and not halt.full and stood > 3 and halt.ask.at and pilot:GetAttribute("GoalAt") then
			assert((pilot:GetAttribute("GoalAt") - halt.ask.at).Magnitude < 1, `The way leads elsewhere ({pilot:GetAttribute("Objective")}) while the stop asks for "{halt.ask.title}"`)
		end
	end
	out.touch = deck.fly.touch
	out.at, out.side = deck.fly.x - deck.goal.at, deck.fly.side
	out.seconds = world.now - began
	out.report = report
	out.share = if report then report.share else math.floor(deck:Progress())
	-- Back home, whole again, and the next flight leads somewhere else.
	if report and mend and people > 1 then
		local flown = deck.flight
		world.run(deck.rest + 1)
		assert(deck.fly.phase == "parked" and deck:Whole() == 1, "The plane is not whole again after a flight")
		assert(#deck:Crew() == 0, "People are still on board after a flight")
		assert((all[1].Character.PrimaryPart.Position - deck.home.Position).Magnitude < 12, "Nobody comes home after a flight")
		assert(report.stars == 0 or deck.flight == flown + 1, "The next flight is the same again")
		assert(not troubles or #troubles:Open() == 0, "Something stays broken on the ground")
		assert(all[2]:GetAttribute("Tool") == nil, "A tool stays in the hand after a flight")
	end
	return out
end

if film then
	-- The same flight for every camera.
	math.randomseed(tonumber(process.args[6]) or 1)
	flight(3, true)
end
local which = process.args[2]
local team, lone, idle
if not which or which == "team" then
	team = flight(3, true)
end
if not which or which == "alone" then
	lone = flight(1, true)
end
if not which or which == "idle" then
	idle = flight(3, false)
end
if process.args[3] == "full" then
	print(serde.encode("json", { team = team, lone = lone, idle = idle }, true))
end
local function good(name: string, x: any)
	if not x then
		return
	end
	assert(x.report, `{name}: the flight never ends, {x.share}% of the way after {math.floor(x.seconds)} seconds`)
	assert(not x.report.crashed, `{name}: crashes at {x.share}% of the way although everything is mended ({x.mended} of {x.broke})`)
	assert(x.report.stars >= 1, `{name}: gets no star`)
end
good("Three people", team)
good("One person alone", lone)
-- Without anything that breaks there is nothing to mend, what else hurts the plane
-- belongs to an ability and is played by its own scenarios.
if team and idle and (team.broke > 0 or idle.broke > 0) then
	local a, b = team.report, idle.report
	assert(not b or b.crashed or b.whole < a.whole or b.stars < a.stars, "Mending changes nothing, a crew that does nothing arrives just as well")
end
local function n(x: any, key: string): number
	return if x then math.floor(x[key] * 10) / 10 else -1
end
print("RISEBRICK_FLIGHT " .. serde.encode("json", {
	flightSeconds = n(team, "seconds"),
	flightStars = if team then team.report.stars else -1,
	flightWhole = if team then team.report.whole else -1,
	flightMended = n(team, "mended"),
	flightBroke = n(team, "broke"),
	flightHigh = n(team, "high"),
	aloneStars = if lone then lone.report.stars else -1,
	aloneWhole = if lone then lone.report.whole else -1,
	aloneSeconds = n(lone, "seconds"),
	aloneKeys = n(lone, "keys"),
	aloneHands = n(lone, "hands"),
	idleShare = n(idle, "share"),
	idleStars = if idle and idle.report then idle.report.stars else 0,
}))
