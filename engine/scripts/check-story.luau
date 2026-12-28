--!strict
-- Plays a story from the lobby to the last page. Two testers go like careful
-- players: they walk around walls, use what the step asks for and hide when
-- something hunts them. Then one is caught on purpose until a friend has to help,
-- both are caught, and at the end the lobby takes the next group.
-- Args: place, optional "solo" to play alone, optional "talk" for a diary,
-- optional "visit" with minutes: writes down until the end what a stranger meets
-- for the first time and when, like scripts/stranger.luau does for other games.
-- "film <folder> <from-to,from-to>" writes ten pictures for every second between,
-- as p sees them: over the shoulder, out of a hiding place or in a scene.
-- "film <folder> hands" writes film-1 to film-10, one picture a second from the
-- moment on at which p does something with their hands for the first time.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local solo = table.find(process.args, "solo") ~= nil
local talk = table.find(process.args, "talk") ~= nil
local r = emulator.roblox
local evidence: { [string]: any } = {}
world.boot()
local V = r.Vector3
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(shared:FindFirstChild("Config"))
local cfg = config.systems["story/chapters"]
local start = world.workspace:FindFirstChild("SpawnLocation").CFrame + V.new(0, 3, 0)
local p = world.join(start)
local q = if solo then nil else world.join(start)
-- The map as the server knows it. The surfaces a client adds span whole rooms.
local touch = require("./touching")(world, r)
local client = clients.attach(world, p)
world.run(1)
client.click("PLAY")
world.run(1)
local story = world.system("story/chapters")
local house = world.system("world/building")
local hiding = world.system("world/hiding")
local beast = world.system("npc/stalker")
local lobby = world.system("core/departures")
local flat = V.new(1, 0, 1)
local feet = require("./feet")(world, r)
local crew = require("./crew")(world, r)
local road = world.system("vehicle/roadcar")
local film = table.find(process.args, "film")
local breathe = require("./breath")(world, hiding, client, p)

local seen = { lines = 0, scenes = 0, scares = 0, struck = 0, lost = 0, freed = 0, wrong = 0, finds = 0, hunted = 0, hid = 0 }
local diary: { string } = {}
-- For a visit: everything new, everything done, every task, with its second.
local visit = table.find(process.args, "visit")
local came = world.now
local met: { [string]: boolean } = {}
local news: { { at: number, kind: string, what: string } } = {}
local deeds: { { at: number, what: string } } = {}
local tasks: { { at: number, what: string } } = {}
local still = { seconds = 0, goal = "", at = 0 }
local answered, task_ = 0, "no goal"
local function second(): number
	return math.round((world.now - came) * 10) / 10
end
local function answer()
	local now = second()
	if now - answered > still.seconds then
		still = { seconds = now - answered, goal = task_, at = answered }
	end
	answered = now
end
local function tell(kind: string, what: string)
	answer()
	if not met[kind .. what] then
		met[kind .. what] = true
		table.insert(news, { at = second(), kind = kind, what = what:sub(1, 80) })
	end
end
do
	local use = world.use
	world.use = function(who: any, part: any, ...): boolean
		local ok = use(who, part, ...)
		if ok then
			answer()
			local prompt = part:FindFirstChildOfClass("ProximityPrompt")
			table.insert(deeds, { at = second(), what = if prompt then prompt.ActionText else part.Name })
		end
		return ok
	end
end
local function note(text: string)
	table.insert(diary, string.format("%6.1f  %s", world.now, text))
	if talk then
		print(diary[#diary])
	end
end
story.Line:Connect(function(who, words)
	seen.lines += 1
	tell("message", words)
	note(`{who}: {words}`)
end)
story.Scene:Connect(function(name)
	seen.scenes += 1
	tell("scene", name)
	note(`scene {name}`)
end)
story.Scared:Connect(function(_, row)
	seen.scares += 1
	tell("message", row.name)
	note(`surprise {row.kind} {row.name}`)
end)
story.Struck:Connect(function(who, n)
	seen.struck += 1
	note(`{who.Name} caught, strike {n}`)
end)
story.Lost:Connect(function()
	seen.lost += 1
	note("all are held, once more")
end)
story.Freed:Connect(function(who)
	seen.freed += 1
	note(`{who.Name} is free again`)
end)
story.Opened:Connect(function(i, title)
	tell("place", title)
	note(`CHAPTER {i} {title}`)
end)
-- What nobody read before the group left its floor.
local unread: { [string]: boolean } = {}
story.Began:Connect(function(_, n, step)
	for _, part in world.workspace.Story:GetChildren() do
		if part.Name:sub(1, 5) == "Read_" and unread[part.Name] == nil then
			unread[part.Name] = true
		end
	end
	tell("goal", step.text)
	task_ = step.text
	table.insert(tasks, { at = second(), what = step.text })
	note(`step {n} {step.kind} {step.text}`)
end)
story.Found:Connect(function()
	seen.finds += 1
	tell("message", "something to read " .. seen.finds)
end)
if beast then
	beast.Spotted:Connect(function(who)
		seen.hunted += 1
		note(`{who.Name} was seen`)
	end)
end
-- What the story lays down lies on something, and every button sits on its thing.
story.Began:Connect(function(_, n, step)
	-- Doors that open with a step have stopped by then.
	world.internal.task.delay(1.2, function()
		if step.kind ~= "code" then
			-- Everything once, then what the players come across.
			local eyes = {}
			for _, who in { p, q } do
				local root = who.Character and who.Character.PrimaryPart
				if root then
					table.insert(eyes, root.Position)
				end
			end
			touch.all(`in chapter {story.Chapter}, step {n}`, if touch.buttons > 0 then eyes else nil)
		end
	end)
end)
local won = false
story.Won:Connect(function()
	won = true
	note("WON")
end)

local function at(who: any): any
	return who.Character.PrimaryPart.Position
end
local function busy(who: any): boolean
	return who:GetAttribute("Loading") == true or who:GetAttribute("Held") == true
end
local function hunted(who: any): boolean
	if not beast then
		return false
	end
	local state = beast:State()
	local node = world.workspace:FindFirstChild("Stalker")
	return (state == "hunt" or state == "warn") and node:GetAttribute("Prey") == who.UserId
end
-- A tester walks like a player would, around walls, 16 studs a second.
local walkers: { [any]: any } = {}
local function go(who: any, to: any, fast: boolean?)
	local w = walkers[who]
	if w and (w.to - to).Magnitude < 1 and #w.path > 0 then
		w.fast = fast
		return
	end
	local from = at(who)
	local path = house:Way(from, to)
	if not path then
		-- Outside of buildings and through halls drawn by hand.
		local way, stuck = feet.way(from, to)
		assert(way or house:At(from), `Nobody can walk from {from} to {to}, the way ends at {stuck}`)
		path = way or { to }
	end
	walkers[who] = { to = to, path = path, fast = fast }
end
local function tick(who: any, dt: number)
	local w = walkers[who]
	if not w or busy(who) or who.Character.PrimaryPart.Anchored then
		return
	end
	if who == p and p:GetAttribute("Watching") then
		return
	end
	-- The next chapter lies somewhere else, the way of the last one ends there.
	if w.seen and ((at(who) - w.seen) * flat).Magnitude > 24 then
		walkers[who] = nil
		return
	end
	local far = (if w.fast then 21 else 15) * dt
	while far > 0 and w.path[1] do
		local here = at(who)
		local gap = (w.path[1] - here) * flat
		-- Buildings have one floor, a way on foot also climbs.
		local rise = if house:At(here) then 0 else w.path[1].Y - here.Y
		if gap.Magnitude <= far then
			world.move(who, r.CFrame.new(w.path[1].X, here.Y + rise, w.path[1].Z))
			far -= gap.Magnitude
			table.remove(w.path, 1)
		else
			world.move(who, r.CFrame.new(here + gap.Unit * far + V.new(0, rise * far / gap.Magnitude, 0)))
			far = 0
		end
	end
	w.seen = at(who)
end
if film then
	local reader = require("./reader")(world, emulator)
	local eyes = require("./eye")
	local skin = client.system("world/skin")
	if skin then
		-- Sculpted figures are drawn as they are, skins over blocks only cost time.
		skin.rules.melt = function()
			return nil
		end
	end
	local folder, parts = process.args[film + 1], {}
	local hands, begun, taken = process.args[film + 2] == "hands", math.huge, 0
	if hands then
		local use = world.use
		world.use = function(who: any, part: any, ...): boolean
			if who == p and story:Now() and begun == math.huge then
				begun = world.now
			end
			return use(who, part, ...)
		end
	end
	for from, to in process.args[film + 2]:gmatch("([%d%.]+)%-([%d%.]+)") do
		table.insert(parts, { tonumber(from) :: number, tonumber(to) :: number })
	end
	local last = 0
	for _, part in parts do
		last = math.max(last, part[2])
	end
	local move, run = world.move, world.run
	local look, ahead, step = V.new(0, 0, -1), V.new(0, 0, -1), 0
	local walked, was = 0, at(p)
	world.move = function(who: any, to: any): any
		local gap = (to.Position - at(who)) * flat
		if who ~= p or gap.Magnitude > 4 then
			return move(who, to)
		end
		if gap.Magnitude > 0.05 then
			look = look:Lerp(gap.Unit, 0.5)
			look = if look.Magnitude < 0.1 then gap.Unit else look.Unit
		end
		return move(who, r.CFrame.lookAt(to.Position, to.Position + look))
	end
	local spotted = -10
	if beast then
		beast.Spotted:Connect(function()
			spotted = world.now
		end)
	end
	local function shoot()
		local camera = world.workspace.CurrentCamera
		local frame, fov, own = camera.CFrame, camera.FieldOfView, false
		if camera.CameraType ~= r.Enum.CameraType.Scriptable then
			fov, own = 70, p.CameraMode == r.Enum.CameraMode.LockFirstPerson
			if own then
				-- Through their own eyes, with the small sway of a walk.
				local eye = at(p) + V.new(0, 1.5 + (if walked > 0.3 then math.sin(step * 2) * 0.12 else 0), 0)
				frame = r.CFrame.lookAt(eye, eye + ahead * 10 - V.new(0, 0.9, 0))
				-- Their flashlight hangs on the camera.
				camera.CFrame = frame
			end
		end
		local wanted = false
		for _, part in parts do
			wanted = wanted or world.now >= part[1] and world.now < part[2]
		end
		if hands and taken < 10 and world.now >= begun + taken then
			wanted = true
			taken += 1
		end
		if not wanted then
			return
		end
		if not own and camera.CameraType ~= r.Enum.CameraType.Scriptable then
			frame = eyes.follow(world, p, r, p:GetAttribute("StartZoom") or 0, ahead).frame
		end
		reader.write(if hands then `{folder}/film-{taken}.json` else string.format("%s/%05d.json", folder, math.round(world.now * 10)), {
			client = client,
			film = true,
			wide = 1280,
			tall = 720,
			frame = frame,
			fov = fov,
			ahead = ahead,
			first = own,
			strides = { if walked > 0.3 then math.sin(step) * 0.7 else 0 },
		})
	end
	-- Nobody walks on with a paper before their eyes.
	local open: any, opened, lit = nil, 0, 0
	local function putAway()
		local button: any = nil
		for _, node in p.PlayerGui:GetDescendants() do
			if node:IsA("TextButton") and node.Name == "Shut" and node.Visible then
				local screen = node:FindFirstAncestorOfClass("ScreenGui")
				button = if screen and screen.Enabled then node else button
			end
		end
		if button ~= open then
			open, opened = button, world.now
		elseif open and world.now - opened > 2 then
			open.Activated.fire()
		end
	end
	world.run = function(seconds: number)
		while seconds > 0.001 do
			putAway()
			-- With a flashlight, but not where its beam would give them away.
			local torch = client.bindings.RisebrickLight
			local dark = hiding:Hidden(p) or p:GetAttribute("Watching") == true
			if torch and story:Now() and (p:GetAttribute("Light") == true) == dark and world.now - lit > 0.5 then
				lit = world.now
				torch.fn("RisebrickLight", r.Enum.UserInputState.Begin, {})
			end
			local part = math.min(seconds, 0.1)
			run(part)
			seconds -= part
			walked = ((at(p) - was) * flat).Magnitude
			was = at(p)
			step += if walked < 4 then walked * 0.55 else 0
			-- Who is hunted looks back for a moment.
			local there = beast and world.now - spotted < 1.4 and beast:Where()
			local goal = if there then (there - was) * flat else look
			if goal.Magnitude > 0.1 then
				ahead = ahead:Lerp(goal.Unit, if there then 0.35 else 0.16)
				ahead = if ahead.Magnitude < 0.05 then goal.Unit else ahead.Unit
			end
			shoot()
			local over = if hands then taken == 10 else world.now > last + 1
			if over then
				print("RISEBRICK_FILM")
				process.exit(0)
			end
		end
	end
end
local function near(who: any, to: any, reach: number): boolean
	return ((at(who) - to) * flat).Magnitude <= reach
end
-- A step that waits for a mechanic of this game: somebody goes to its place and
-- uses what can be used there, again and again, and lets go when the hunter comes.
local function labour(who: any, step: any)
	assert(step.spots[1], `Nobody knows where "{step.text}" is done, name its spot`)
	local goal = house:Spot(step.spots[1]).Position
	if not near(who, goal, 14) then
		go(who, goal)
		return
	end
	local best, least = nil, 22
	for _, one in world.workspace:GetDescendants() do
		if one:IsA("ProximityPrompt") and one.Enabled and one.ActionText ~= "Hide / Exit" and one.Parent:IsA("BasePart") then
			local far = (one.Parent.Position - goal).Magnitude
			if far < least then
				best, least = one.Parent, far
			end
		end
	end
	if not best then
		return
	elseif not near(who, best.Position, 5) then
		go(who, best.Position)
		return
	end
	evidence.storyLabour = (evidence.storyLabour or 0) + 1
	world.use(who, best, function(seconds: number)
		local till = world.now + seconds
		while world.now < till do
			world.run(0.2)
			if hunted(who) then
				return false
			end
		end
		return true
	end)
end
-- Looking for a way is the dear part of this check: whoever runs for a hiding
-- place keeps it for half a second, and a paper behind a door is asked for once a
-- second.
local chosen: { [any]: { h: any, at: number } } = {}
local asked: { [any]: { ok: boolean, at: number } } = {}
local function reachable(part: any): boolean
	local old = asked[part]
	if not old or world.now - old.at > 1 then
		old = { ok = house:Way(at(p), part.Position) ~= nil, at = world.now }
		asked[part] = old
	end
	return old.ok
end
local function closest(who: any): any
	local old = chosen[who]
	if old and world.now - old.at < 0.5 then
		return old.h
	end
	-- The closest place nobody sits in.
	local best, least = nil :: any, math.huge
	for _, h in house:Hides() do
		if house:At(h.front) == house:At(at(who)) then
			local taken = false
			for _, other in { p, q } do
				taken = taken or (other ~= who and hiding:Hidden(other) and near(other, h.inside, 3))
			end
			local way = not taken and house:Way(at(who), h.front)
			if way then
				local x, z, long = at(who).X, at(who).Z, 0
				for _, v in way do
					long += math.sqrt((v.X - x) ^ 2 + (v.Z - z) ^ 2)
					x, z = v.X, v.Z
				end
				if long < least then
					best, least = h, long
				end
			end
		end
	end
	chosen[who] = if best then { h = best, at = world.now } else nil
	return best
end
local function hide(who: any): boolean
	local best = closest(who)
	if not best then
		return false
	end
	if near(who, best.front, 4) then
		local area = world.workspace.Map:FindFirstChild(best.area)
		chosen[who] = nil
		if world.use(who, area:FindFirstChild("Hide_" .. best.id)) then
			seen.hid += 1
			walkers[who] = nil
			return true
		end
	end
	go(who, best.front, true)
	return false
end
local function leaveHiding(who: any)
	for _, h in house:Hides() do
		if near(who, h.inside, 2) then
			local area = world.workspace.Map:FindFirstChild(h.area)
			world.use(who, area:FindFirstChild("Hide_" .. h.id))
			return
		end
	end
end
local roles: { [any]: string } = {}
local idle: { [any]: number } = {}
local read: { [any]: boolean } = {}
-- What a player does this moment. careless ones do not run away.
-- How often a scene took the screen of the first player.
local frights = 0
p:GetAttributeChangedSignal("Watching"):Connect(function()
	frights += 1
end)
-- Gets into the car and drives along the arrows to the goal, slower in corners.
local function drive(who: any)
	local name, seat = road:Seated(who)
	if not name then
		local door = world.workspace.Cars.Car1.Door
		if near(who, door.Position, 7) then
			world.use(who, door)
			walkers[who] = nil
		else
			go(who, door.Position)
		end
		return
	elseif seat ~= 1 then
		-- Whoever got in first has the wheel, the other one looks out of the window.
		return
	end
	local s, path = road:State(name), road:Path()
	local along = road.rules.along(path, s.x, s.z)
	local ax, az = road.rules.on(path, math.min(path.all, along + 10 + s.v * 0.35))
	local bx, bz = road.rules.on(path, math.min(path.all, along + 34 + s.v * 0.7))
	local function turn(x: number, z: number): number
		local want = math.atan2(x - s.x, -(z - s.z)) - s.yaw
		return (want + math.pi) % (2 * math.pi) - math.pi
	end
	local want = math.min(56, math.max(9, (path.all - along) * 0.7), if math.abs(turn(bx, bz)) > 0.3 then 17 else 56)
	local x, y = math.clamp(turn(ax, az) * 2.6, -1, 1), math.clamp((want - s.v) * 0.25, -1, 1)
	if path.all - along < 6 then
		y = if s.v > 1 then -1 else 0
	end
	world.tell(who, "car", { x = math.round(x * 10) / 10, y = math.round(y * 10) / 10 })
end
local function act(who: any, index: number)
	if busy(who) then
		return
	end
	local w = story:Now()
	if not w then
		return
	end
	if roles[who] == "bait" and beast and beast:Where() then
		if hiding:Hidden(who) then
			leaveHiding(who)
		end
		local there = beast:Where()
		if near(who, there, 40) or beast:State() ~= "still" then
			go(who, there)
		end
		return
	end
	-- Friends are helped first.
	for _, other in { p, q } do
		if other ~= who and other:GetAttribute("Held") and not hiding:Hidden(who) and not hunted(who) then
			local part = world.workspace.Story:FindFirstChild("Held_" .. other.Name)
			if part and roles[who] ~= "bait" then
				if near(who, part.Position, 6) then
					world.use(who, part)
				else
					go(who, part.Position)
				end
				return
			end
		end
	end
	if hiding:Hidden(who) then
		local there = beast and beast:Where()
		local calm = not there or (at(who) - there).Magnitude > 30 or beast:State() == "still"
		local busy_beast = there and beast:State() ~= "roam" and beast:State() ~= "still" and beast:State() ~= "recover"
		if w.step.kind == "hide" or busy_beast then
			calm = false
		end
		if calm or world.now - (idle[who] or 0) > 40 and w.step.kind ~= "hide" then
			leaveHiding(who)
			table.clear(asked)
		end
		return
	end
	idle[who] = world.now
	for other, role in roles do
		if role == "bait" and other ~= who and not hunted(who) then
			-- The friend stays close and waits, so there is somebody to help.
			return
		end
	end
	local escaping = w.step.kind == "reach" and w.step.creature == "hunt"
	if hunted(who) and not escaping or w.step.kind == "hide" then
		hide(who)
		return
	end
	local step = w.step
	-- One of them reads everything that lies on the way, the other one waits for that.
	local there = beast and beast:Where()
	local quiet = not beast or beast:State() == "away" or beast:State() == "still"
	if not quiet and there then
		quiet = beast:State() == "roam" and (at(who) - there).Magnitude > math.min(55, beast.cfg.sight + 6)
	end
	-- The way out is open. Whoever left something unread sneaks back once more,
	-- for as long as nobody chases them.
	if step.kind == "reach" and step.creature ~= "hunt" and not hunted(who) then
		w.back = w.back or world.now
		quiet = quiet or world.now - w.back < 60
	end
	if quiet and step.kind ~= "survive" and step.kind ~= "talk" and p.Parent then
		for _, part in world.workspace.Story:GetChildren() do
			local open = part.Name:sub(1, 5) == "Read_" and not read[part]
			-- Out of a hiding place no way leads anywhere yet, the friend waits for that too.
			if open and (reachable(part) or who ~= p and hiding and hiding:Hidden(p)) then
				if who ~= p then
					walkers[who] = nil
					return
				end
				if near(who, part.Position, 5) then
					read[part], unread[part.Name] = true, false
					assert(world.use(who, part), `{part.Name} cannot be read`)
				else
					go(who, part.Position)
				end
				return
			end
		end
	end
	-- Two share the work: the second one starts from the other end.
	if step.kind == "reach" and who.Character:FindFirstChildOfClass("Humanoid").SeatPart then
		world.sit(who, nil)
		return
	elseif step.kind == "wait" and step.system == "vehicle/roadcar" then
		drive(who)
		return
	elseif step.kind == "wait" and who:GetAttribute("Watching") then
		return
	elseif step.kind == "wait" and crew then
		-- Whoever got to the wheel first flies, the other one runs.
		if who == (crew.deck:Pilot() or p) then
			crew.pilot(who, 0.1, q == nil, true)
		else
			crew.help(who, 0.1)
		end
		return
	elseif step.kind == "wait" and step.system:sub(1, 7) == "custom/" then
		labour(who, step)
		return
	elseif step.kind == "reach" then
		go(who, house:Spot(step.spots[1]).Position, escaping)
		return
	elseif step.kind == "survive" or step.kind == "talk" or step.kind == "watch" then
		return
	end
	local goal, part = nil, nil
	local best = math.huge
	for i, one in w.open do
		if i == 0 and story.rules.progress(w.done) < #step.spots then
			continue
		elseif step.kind == "choose" and i ~= step.right and not (seen.wrong > 0) and roles.wrong ~= nil then
			-- Somebody takes the wrong one first, once.
			goal, part = one.Position, one
			break
		elseif step.kind == "choose" and i ~= step.right then
			continue
		end
		local far = (one.Position - at(who)).Magnitude * (if index == 2 then -1 else 1)
		if far < best then
			best, goal, part = far, one.Position, one
		end
	end
	if not goal or not part then
		return
	end
	-- Once nobody does anything: the next thing has to make itself noticed.
	local help = story.cfg.help
	local calm = not beast or beast:State() == "away"
	if evidence.storyHelps == nil and help > 0 and calm and not visit and not film then
		evidence.storyHelps = 0
		world.run(help + 1)
		for _, one in w.open do
			local light = one:FindFirstChild("Help")
			if light and light.Brightness > 0.5 then
				evidence.storyHelps = 1
			end
		end
		assert(evidence.storyHelps == 1 or w.finished or story:Now() ~= w or not (not beast or beast:State() == "away"), `Whoever is stuck in "{step.text}" gets no help after {help} seconds`)
		return
	end
	if near(who, goal, 5) then
		if step.kind == "choose" and part ~= w.open[step.right] then
			seen.wrong += 1
		end
		local before = frights
		assert(world.use(who, part), `{part.Name} cannot be used`)
		if part == w.open[0] and w.step.kind == "code" then
			local code = table.concat(w.code)
			if who == p then
				-- The digits are typed on the real keypad, once wrongly.
				client.settle()
				-- Caught in front of the door: a scene shut the pad, so it is opened again.
				local function taken(): boolean
					return frights > before and not p.PlayerGui:FindFirstChild("Keypad")
				end
				if evidence.storyTypedWrong == nil then
					for i = 1, #w.code do
						if taken() then
							return
						end
						client.press_key(tostring(w.code[i] % 9 + 1))
					end
					world.run(0.3)
					assert(story:Now() == w and not w.finished, "A wrong code opened it")
					evidence.storyTypedWrong = 1
				end
				for i = 1, #w.code do
					if taken() then
						return
					end
					client.press_key(tostring(w.code[i]))
				end
				world.run(0.4)
				assert(w.finished, "The right code " .. code .. " did not work")
			end
		end
	else
		go(who, goal)
	end
end
-- Buttons of the keypad by the digit on them.
function client.press_key(digit: string)
	local gui = p.PlayerGui:FindFirstChild("Keypad")
	assert(gui, "The keypad did not open")
	for _, node in gui:GetDescendants() do
		if node:IsA("TextButton") and node.Text == digit then
			node.Activated.fire()
			world.run(0.05)
			return
		end
	end
	error("No key " .. digit)
end
local function group(): { any }
	return if q then { p, q } else { p }
end
-- Runs until done says so.
local function play(limit: number, done: () -> boolean, what: string)
	local till = world.now + limit
	local moved, stuck = 0, {} :: { any }
	while not done() do
		for i, who in group() do
			act(who, i)
		end
		for _, who in group() do
			tick(who, 0.1)
			breathe(who)
			-- Whoever sits in a cupboard while it walks past has enough going on.
			local there = beast and beast:Where()
			if visit and there and hiding:Hidden(who) and (at(who) - there).Magnitude < 24 then
				answer()
			end
		end
		world.run(0.1)
		if world.now - moved > 60 then
			moved = world.now
			local w = story:Now()
			local now = `{story.Chapter}.{story.Step}`
			if stuck[1] == now and w and w.step.kind ~= "survive" and #stuck >= 5 then
				error(`{what}: nobody gets on in chapter {story.Chapter}, step {story.Step} ({w.step.kind} {w.step.text}). Beast {if beast then beast:State() else ""}, tester at {at(p)}, goal {story:Goal(p)}\n{table.concat(diary, "\n", math.max(1, #diary - 14))}`)
			end
			if stuck[1] ~= now then
				stuck = {}
			end
			table.insert(stuck, now)
		end
		if world.now > till then
			error(`{what}: not over after {limit} seconds, chapter {story.Chapter}, step {story.Step}\n{table.concat(diary, "\n", math.max(1, #diary - 14))}`)
		end
	end
end
local function board(list: { any })
	if not lobby then
		return
	end
	local place = lobby.cfg.places[1]
	local part = house:Part(place.spot)
	for _, who in list do
		walkers[who] = nil
		world.move(who, r.CFrame.new(part.Position))
	end
	world.run(0.6)
	assert(part:GetAttribute("Taken") == #list, "Not everybody is in the group")
end
local begin = world.now
if lobby then
	board(group())
	-- Nobody leaves with a group they stepped out of.
	if q then
		world.move(q, start)
		world.run(0.6)
		assert(q:GetAttribute("Boarding") == nil, "Whoever steps out still belongs to the group")
		board(group())
	end
	client.settle()
	client.click(client.system("ui/style"):Words(lobby.cfg.goText))
	world.run(0.3)
	local left = house:Part(lobby.cfg.places[1].spot):GetAttribute("Leaves")
	assert(left and left - world.workspace:GetServerTimeNow() <= lobby.cfg.soon + 0.5, "The leader cannot start")
end
play(60, function()
	return story:Running() and story:Now() ~= nil
end, "The way into the story")
evidence.storyLobbySeconds = math.floor(world.now - begin)
-- First they play well.
begin = world.now
roles.wrong = "once" :: any
play(3600, function()
	return won
end, "The story")
evidence.storySeconds = math.floor(world.now - begin)
if visit then
	answer()
	assert(#world.errors == 0, tostring(world.errors[1]))
	local walked = second()
	local minutes = math.min(tonumber(process.args[visit + 1]) or 10, walked / 60)
	print("RISEBRICK_STRANGER " .. serde.encode("json", {
		minutes = minutes,
		news = news,
		stuck = still,
		walking = 0,
		waiting = 0,
		purchases = 0,
		coins = {},
		deeds = deeds,
		goals = tasks,
	}))
	process.exit(0)
end
evidence.storyChapters = #cfg.chapters
evidence.storyLines, evidence.storyScenes, evidence.storySurprises = seen.lines, seen.scenes, seen.scares
evidence.storyHunted, evidence.storyHid, evidence.storyStrikes = seen.hunted, seen.hid, seen.struck
for _, who in group() do
	local d = story.save:Get(who)
	assert(d and d.story and d.story.wins == 1 and d.story.at == 1, "The victory was not saved")
end
local finds = 0
for _, chapter in cfg.chapters do
	finds += #chapter.finds
end
local missed = {}
for name, open in unread do
	if open then
		table.insert(missed, name:sub(6))
	end
end
assert(seen.finds >= finds, `Only {seen.finds} of {finds} things to read can be reached, not {table.concat(missed, ", ")}`)
world.run(cfg.win.seconds + 8)
if lobby then
	assert(not story:Running(), "The story does not end")
	for _, who in group() do
		assert((at(who) - start.Position).Magnitude < 40, "Nobody brought them home to the lobby")
		-- The lobby may lead to the start again, everything else belongs to the story.
		local left = who:GetAttribute("Objective")
		assert(who:GetAttribute("InStory") == nil and left == who:GetAttribute("Led"), "Something of the story is left over")
	end
end
-- Then they lose on purpose, wherever the creature first walks freely.
if beast then
	local first, step = nil, nil
	for i, chapter in cfg.chapters do
		for k, s in chapter.steps do
			if (s.creature == "roam" or s.creature == "hunt") and not first then
				first, step = i, k
			end
		end
	end
	if first then
		won = false
		local before = { struck = seen.struck, freed = seen.freed, lost = seen.lost }
		for _, who in group() do
			walkers[who] = nil
		end
		world.internal.task.spawn(function()
			story:Begin(table.clone(group()), first)
		end)
		play(900, function()
			return story.Chapter == first and story.Step >= step and beast:Where() ~= nil and beast:State() ~= "still"
		end, "Getting to the creature")
		if q then
			roles[q] = "bait"
			play(400, function()
				return seen.freed > before.freed
			end, "Being caught and helped")
			evidence.storyFreed = seen.freed - before.freed
		end
		roles[p] = "bait"
		if q then
			roles[q] = "bait"
		end
		play(500, function()
			return seen.lost > before.lost
		end, "Losing")
		evidence.storyLost = seen.lost - before.lost
		roles = {}
		world.run(8)
		for _, who in group() do
			assert(not who:GetAttribute("Held") and who:GetAttribute("Strikes") == 0, "A new try begins with old strikes")
			assert(not who.Character.PrimaryPart.Anchored, "A new try begins tied up")
		end
		-- They leave in the middle, the next group finds an open lobby.
		if q then
			world.leave(q)
			assert(story:Running(), "The story ends when one of two leaves")
			q = nil
		end
	end
end
assert(#world.errors == 0, "The story runs into an error: " .. tostring(world.errors[1]))
assert(#touch.findings == 0, "Not where it belongs: " .. table.concat(touch.findings, "; "))
evidence.storyFinds = seen.finds
if talk then
	local file = require("@lune/fs")
	if process.args[4] then
		file.writeFile(process.args[4], table.concat(diary, "\n"))
	end
end
print("RISEBRICK_STORY " .. serde.encode("json", evidence))
process.exit(0)
