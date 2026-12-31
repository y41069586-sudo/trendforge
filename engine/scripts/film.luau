--!strict
--[[
	Films somebody who plays in the exported place (Lune): ten pictures for every
	second, as they see it. check-story.luau films a story with it, stranger.luau
	every other game. Testers jump from place to place in short steps, for a film
	they walk.
]]
export type Options = {
	folder: string,
	-- "from-to,from-to" in seconds of the world, or "hands": film-1 to film-10, one
	-- picture a second from the moment on at which p first does something, or
	-- "moments:5,20": one picture each, so many seconds after they came.
	parts: string,
	-- Whether using something counts already, for "hands".
	counts: (() -> boolean)?,
	-- Called before every step of time.
	each: (() -> ())?,
	-- What draws the eyes away from the way one goes, a direction.
	drawn: (() -> any)?,
	-- Everybody walks to where they are moved, around walls, friends one behind the other.
	glide: boolean?,
	-- Pictures a second, 10 without it. Time passes in these steps all along, so a
	-- game goes the same way whichever parts of it are filmed.
	rate: number?,
	-- Only every n-th picture, to look for good moments first.
	every: number?,
	-- How far the camera turns to p, 0 to 1: an upright picture is narrow, and whoever
	-- drives at the edge of a wide one would leave it. The game does not notice.
	aim: number?,
	-- Width and height of the screen, 1280 x 720 without it.
	wide: number?,
	tall: number?,
}
return function(world: any, emulator: any, client: any, p: any, o: Options)
	local process = require("@lune/process")
	local r = emulator.roblox
	local V = r.Vector3
	local flat = V.new(1, 0, 1)
	local reader = require("./reader")(world, emulator)
	local eyes = require("./eye")
	local feet = require("./feet")(world, r)
	local film = {}
	local rate, shots = o.rate or 10, 0
	local function at(who: any): any
		return who.Character.PrimaryPart.Position
	end
	local skin = client.system("world/skin")
	if skin then
		-- Sculpted figures are drawn as they are, skins over blocks only cost time.
		skin.rules.melt = function()
			return nil
		end
	end
	local parts: { { number } } = {}
	local hands, begun, taken = o.parts == "hands", math.huge, 0
	if hands then
		local use = world.use
		world.use = function(who: any, part: any, ...): boolean
			if who == p and begun == math.huge and (not o.counts or o.counts()) then
				begun = world.now
			end
			return use(who, part, ...)
		end
	end
	-- What the pictures of single moments are called: the second they show.
	local moments: { { at: number, name: string } } = {}
	local alone, came = o.parts:match("^moments:(.+)$"), world.now
	for name in (alone or ""):gmatch("%d+") do
		table.insert(moments, { at = came + (tonumber(name) :: number), name = name })
	end
	for from, to in o.parts:gmatch("([%d%.]+)%-([%d%.]+)") do
		table.insert(parts, { tonumber(from) :: number, tonumber(to) :: number })
	end
	local last = 0
	for _, part in parts do
		last = math.max(last, part[2])
	end
	local move, run = world.move, world.run
	local look, ahead, step = V.new(0, 0, -1), V.new(0, 0, -1), 0
	local drift = V.zero
	local walked, was = 0, at(p)

	-- Where everybody still goes, and the steps of p for whoever follows them.
	local ways: { [any]: { any } } = {}
	local trail: { any } = {}
	local built = -100
	local function path(from: any, to: any): { any }?
		if world.now - built > 20 then
			feet.fresh()
			built = world.now
		end
		return (feet.way(from, to))
	end
	--- The next point of a way on foot, `far` studs on, or nil when they are there.
	local kept: { goal: any, way: { any } }? = nil
	function film.toward(here: any, goal: any, far: number): any
		if not kept or (kept.goal - goal).Magnitude > 2 or world.now - built > 20 then
			kept = { goal = goal, way = path(here, goal) or { goal } }
		end
		local way = (kept :: any).way
		while way[1] do
			local gap = (way[1] - here) * flat
			if gap.Magnitude > far then
				local rise = (way[1].Y - here.Y) * far / gap.Magnitude
				return here + gap.Unit * far + V.new(0, rise, 0)
			end
			far -= gap.Magnitude
			here = way[1]
			table.remove(way, 1)
			if not way[1] then
				return here
			end
		end
		-- They stand before it and look at it.
		local gap = (goal - here) * flat
		look = if gap.Magnitude > 0.5 then gap.Unit else look
		return nil
	end
	world.move = function(who: any, to: any): any
		local point = if typeof(to) == "CFrame" then to.Position else to
		local gap = (point - at(who)) * flat
		if o.glide and who ~= p and (point - at(p)).Magnitude < 0.5 then
			-- Whoever is told to stand where p stands walks behind them.
			return
		elseif o.glide and who ~= p and gap.Magnitude < 40 then
			-- Nobody works inside of a table.
			local way = path(at(who), point)
			local stand = way and way[#way]
			ways[who] = nil
			return move(who, if stand and (stand - point).Magnitude < 6 then r.CFrame.lookAt(stand, V.new(point.X, stand.Y, point.Z)) else to)
		elseif o.glide and who == p and gap.Magnitude < 12 then
			ways[p] = { point }
			return
		elseif who ~= p or gap.Magnitude > 4 then
			return move(who, to)
		end
		if gap.Magnitude > 0.05 then
			look = look:Lerp(gap.Unit, 0.5)
			look = if look.Magnitude < 0.1 then gap.Unit else look.Unit
		end
		return move(who, r.CFrame.lookAt(point, point + look))
	end

	local function glide(part: number)
		local here = at(p)
		local crumb = trail[#trail]
		if not crumb or (crumb - here).Magnitude > 1 then
			table.insert(trail, here)
		end
		local n = 0
		for _, who in world.game:GetService("Players"):GetPlayers() do
			local body = who.Character and who.Character:FindFirstChildOfClass("Humanoid")
			if not body or body.SeatPart or who.Character.PrimaryPart.Anchored then
				-- Whom the game carries somewhere has forgotten where they were going.
				ways[who] = nil
				kept = if who == p then nil else kept
				continue
			end
			local goal = ways[who] and ways[who][1]
			if who ~= p then
				n += 1
				goal = trail[#trail - n * 4]
				if goal and (goal - at(who)).Magnitude > 60 then
					move(who, goal)
					continue
				end
			end
			if not goal then
				continue
			end
			local gap = (goal - at(who)) * flat
			local rise = goal.Y - at(who).Y
			local far = math.min(gap.Magnitude, body.WalkSpeed * part * (if who == p then 1 else 1.2))
			if gap.Magnitude < 0.05 then
				ways[who] = nil
				if math.abs(rise) > 0.05 then
					move(who, who.Character.PrimaryPart.CFrame + V.new(0, rise, 0))
				end
				continue
			end
			local spot = at(who) + gap.Unit * far + V.new(0, rise * far / gap.Magnitude, 0)
			local face = gap.Unit
			if who == p then
				look = look:Lerp(face, 0.4)
				look = if look.Magnitude < 0.1 then face else look.Unit
				face = look
			end
			move(who, r.CFrame.lookAt(spot, spot + face))
		end
	end

	local function within(): boolean
		for _, part in parts do
			if world.now >= part[1] and world.now < part[2] then
				return true
			end
		end
		return false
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
		local wanted = within()
		if hands and taken < 10 and world.now >= begun + taken then
			wanted = true
			taken += 1
		end
		local moment = moments[1]
		if moment and world.now >= moment.at then
			wanted = true
			table.remove(moments, 1)
		end
		shots += if wanted then 1 else 0
		if not wanted or (shots - 1) % (o.every or 1) ~= 0 then
			return
		end
		if not own and camera.CameraType ~= r.Enum.CameraType.Scriptable then
			frame = eyes.follow(world, p, r, p:GetAttribute("StartZoom") or 0, ahead).frame
			-- The game clears what stands before their camera, so it has to know where that is.
			camera.CFrame = frame
		end
		if o.aim then
			local to = frame:PointToObjectSpace(at(p))
			frame *= r.CFrame.Angles(0, -math.atan2(to.X, -to.Z) * o.aim, 0)
		end
		local name = if moment then `played-{moment.name}` elseif hands then `film-{taken}` else string.format("%05d", math.round(world.now * rate))
		reader.write(`{o.folder}/{name}.json`, {
			client = client,
			film = true,
			wide = o.wide or 1280,
			tall = o.tall or 720,
			frame = frame,
			fov = fov,
			ahead = ahead,
			first = own,
			strides = { if walked > 0.3 then math.sin(step) * 0.7 else 0 },
		})
	end
	world.run = function(seconds: number)
		while seconds > 0.001 do
			if o.each then
				o.each()
			end
			local part = math.min(seconds, 1 / rate)
			if o.glide then
				glide(part)
			end
			run(part)
			seconds -= part
			local gone = (at(p) - was) * flat
			walked = gone.Magnitude
			-- Whoever pushes or is carried looks where it goes, not at what they grabbed.
			drift = if ways[p] or walked > 4 or walked < 0.02 then drift * 0.9 else drift + gone
			was = at(p)
			step += if walked < 4 then walked * 0.55 else 0
			local there = if drift.Magnitude > 1.2 then drift.Unit else o.drawn and o.drawn()
			-- And they keep looking there when they let go.
			look = if drift.Magnitude > 1.2 then drift.Unit else look
			drift = if drift.Magnitude > 1.5 then drift.Unit * 1.5 else drift
			local goal = there or look
			if goal.Magnitude > 0.1 then
				ahead = ahead:Lerp(goal.Unit, if there then 0.35 else 0.16)
				ahead = if ahead.Magnitude < 0.05 then goal.Unit else ahead.Unit
			end
			shoot()
			if if alone then #moments == 0 elseif hands then taken == 10 else world.now > last + 1 then
				print("RISEBRICK_FILM")
				process.exit(0)
			end
		end
	end
	return film
end
