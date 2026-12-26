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
						client = client, wide = size.X, tall = size.Y, frame = frame, fov = fov, ahead = ahead, first = false,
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
	local out = { seconds = 0, high = 0, lost = 0, mended = 0, broke = 0, aboard = 0, worst = 0, seen = {} :: { [string]: number } }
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
		world.tell(all[2], "deck", { what = "engine", value = 1 })
		world.tell(all[2], "stick", { x = 1, y = 1 })
		world.run(0.2)
		assert(not deck.fly.engines[1].on, "Somebody without the wheel starts an engine")
	end
	local began = world.now
	while not report and world.now - began < 420 do
		for i, p in all do
			if i == 1 and people > 1 then
				crew.steer(p)
			elseif i == 1 then
				-- Alone: only leave the wheel with air below and nothing ahead.
				local f = deck.fly
				local calm = f.phase == "flying" and f.y > 130 and deck.goal.at - f.x > 3400 and math.abs(f.roll) < 14 and f.vx > deck.cfg.stall * 1.25
				local open = if troubles then #troubles:Open() else 0
				if mend and open > 0 and (calm or not deck:Pilot() and f.y > 80) then
					if deck:Pilot() then
						world.sit(p, nil)
					end
					crew.help(p, dt)
				elseif deck:Pilot() then
					crew.steer(p)
				else
					local before = p:GetAttribute("GoalAt")
					p:SetAttribute("GoalAt", deck.wheel.Position)
					crew.help(p, dt)
					p:SetAttribute("GoalAt", before)
				end
			elseif mend then
				crew.help(p, dt)
			end
		end
		out.high = math.max(out.high, deck.fly.y)
		out.worst = math.max(out.worst, math.abs(deck.fly.roll))
		world.run(dt)
		assert(#world.errors == 0, tostring(world.errors[1]))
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
if team and idle then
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
	idleShare = n(idle, "share"),
	idleStars = if idle and idle.report then idle.report.stars else 0,
}))
