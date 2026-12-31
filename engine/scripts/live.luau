--!strict
--[[
	Reads every visible part of a RUNNING game (Lune) for pictures: what the server
	builds after the start, like stations and the finds of its players, is there.

	  lune run scripts/live.luau <game.rbxlx> <geometry.json> [players] [moments]

	Same form as scripts/geometry.luau. Pens are filled with finds of the game, the
	later a player joined the fewer. Moments, separated by commas, also run the
	client of the first player and write <geometry>-<moment>.json with the camera,
	the people and everything on the screen (1280 x 720):
	  play  later  meter  flight  outline  reveal  after  window:<id>  area:<id>@<turn>
	  top: the whole map from above  phone:play  phone:window:<id>: a small phone
	  scene:<name>@<tenths>: a scene somebody wrote for this game.
	  seat:<spot>: what somebody sees who sits there and steers
	  drive:door  drive:seat  drive:behind: a small vehicle of the garage
	  at:<spot>@<degrees>: what somebody sees who walked up to that spot, the thing
	  it is about lies in this direction, 0 is where the spot itself looks
	  film:<n>@<tenths>: the same scenario walked on foot, so many tenths of a second
	  after its first step, what ten seconds of play look like
	  act:<n>@<tenths>: plays scenario n of the game up to its last action and
	  shows what the first player sees so many tenths of a second later
	Colours of the sky are in `air`. Roblox computes light, labels and avatars
	itself, so a picture made from this is a preview, never a screenshot.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local give = require("./give")
local crews = require("./crew")
local eyes = require("./eye")

local path, target = process.args[1], process.args[2]
assert(path and target, "Pass a place and an output file")
local count = tonumber(process.args[3]) or 3
local world = emulator.open(path)
-- The first seconds of a new player: nobody waits before them.
local quick = process.args[4] ~= nil
for _, name in (process.args[4] or ""):split(",") do
	quick = quick and name:match("^film:") ~= nil
end
-- Pictures of one scenario begin the way that scenario does.
local only: number? = nil
for _, name in (process.args[4] or ""):split(",") do
	local n = tonumber((name:match("^act:(%d+)@") or name:match("^film:(%d+)@")) :: any)
	if not name:match("^eye:") then
		only = if n and (not only or only == n) then n else -1
	end
end
if only and only > 0 then
	local near = path:match("^(.*)/[^/]*$") or "."
	local list = near .. "/scenarios.json"
	local file = process.env.SPEC or near .. "/../spec.json"
	local all = if fs.isFile(list) then serde.decode("json", fs.readFile(list)) elseif fs.isFile(file) then serde.decode("json", fs.readFile(file)).scenarios else {}
	world.begin(all[only] and all[only].from)
end
world.boot()
local spawn = world.workspace:FindFirstChild("SpawnLocation")
for i = 1, count do
	world.join(spawn.CFrame + emulator.roblox.Vector3.new(i * 5, 3, 0))
	world.run(if quick then 0.05 else 0.5)
end
local pens, save = world.system("economy/collection"), world.system("core/save")
if pens then
	local kinds = pens.cfg.kinds
	for i, p in world.game:GetService("Players"):GetPlayers() do
		save:Update(p, function(d: any)
			local slots = math.max(pens.cfg.slots, pens.cfg.maxSlots - (i - 1) * 5)
			d.slots, d.pen = slots, {}
			for n = 1, slots do
				-- The strongest first, all of them grown up.
				d.pen[tostring(n)] = { kind = math.max(1, #kinds - (i - 1) * 9 - (n - 1) * 2), coat = if n == 3 then "Golden" else nil }
			end
			return true
		end)
		pens:Redraw(p)
	end
end
world.run(if quick then 0.1 else 2)

local reader = require("./reader")(world, emulator)
local read = reader.read
local client: any = nil
local map = world.workspace:FindFirstChild("Map")
-- Whoever is here has rolled a few times, the first one the most.
local rolls = world.system("economy/rolls")
if rolls and (process.args[4] or ""):find("window:", 1, true) then
	for i, p in world.game:GetService("Players"):GetPlayers() do
		for _ = 1, 30 // i do
			world.skip(rolls.cfg.rest)
			rolls:Roll(p)
		end
	end
	world.run(0.2)
end
if not process.args[4] then
	local parts = read()
	fs.writeFile(target, serde.encode("json", { parts = parts, land = require("./land")(map) }))
	print(`{#parts} parts`)
	return
end

local r = emulator.roblox
local me = world.game:GetService("Players"):GetPlayers()[1]
-- Sculpted figures are drawn as they are. Everything else keeps its parts, the
-- calculated skins over them would only cost time here.
-- Without the experience setting for meshes and pictures: RISEBRICK_BARE=1
client = require("./client").attach(world, me, process.env.RISEBRICK_BARE == "1")
local skin = client.system("world/skin")
if skin then
	skin.rules.melt = function()
		return nil
	end
end
world.run(if quick then 0.1 else 1)
client.click("PLAY")
client.settle()
world.run(if quick then 0.1 else 3)
-- A picture shows the game after everything has got its surface.
for _ = 1, 240 do
	if not skin or skin.failed or skin:Waiting() == 0 then
		break
	end
	world.run(0.5)
end
local zoom = me:GetAttribute("StartZoom") or 0
local ahead = eyes.facing(me, r)
-- Screen of the picture, a phone is held sideways.
local wide, tall = 1280, 720
-- What this player works at, somebody who sees through their own eyes looks there.
local busy: any = nil
local function save_(name: string, free: boolean?, from: any?, bare: boolean?, first: boolean?)
	local camera = world.workspace.CurrentCamera
	local frame, fov = camera.CFrame, camera.FieldOfView
	if free and me.CameraMode == r.Enum.CameraMode.LockFirstPerson then
		local root = me.Character.PrimaryPart
		local eye = root.Position + r.Vector3.new(0, 1.5, 0)
		local goal = if busy and busy.Parent then busy.Position else nil
		if not goal or (goal - eye).Magnitude > 12 or (goal - eye).Magnitude < 0.3 then
			goal = eye + root.CFrame.LookVector * 10 - r.Vector3.new(0, 0.9, 0)
		end
		-- Nobody stares at their own feet: whatever lies right below is seen at a slant.
		local flat = (goal - eye) * r.Vector3.new(1, 0, 1)
		if eye.Y - goal.Y > flat.Magnitude * 1.1 then
			goal = eye + (if flat.Magnitude > 0.3 then flat.Unit else root.CFrame.LookVector) * 10 - r.Vector3.new(0, 7, 0)
		end
		frame, fov, first = r.CFrame.lookAt(eye, goal), 70, first or from == nil
	elseif free then
		local view = eyes.follow(world, me, r, zoom, ahead)
		frame, fov = view.frame, 70
		first = first or (from == nil and view.inside)
	end
	local file = target:gsub("%.json$", "") .. "-" .. name:gsub("[:@]", "-") .. ".json"
	print(name, reader.write(file, { client = client, wide = wide, tall = tall, frame = from or frame, fov = fov, ahead = ahead, bare = bare, first = first }))
end
local function until_(ready: () -> boolean, longest: number)
	local from = world.now
	while not ready() and world.now - from < longest do
		world.run(0.05)
	end
end
local spots = {}
for _, node in map:GetDescendants() do
	if node:IsA("BasePart") and node.Name:match("^Launch%d+$") then
		table.insert(spots, node)
	end
end
table.sort(spots, function(a, b)
	return a.Name < b.Name
end)
local pad = spots[math.max(1, #spots // 2 + 1)]
local wanted: { [string]: boolean } = {}
for _, name in process.args[4]:split(",") do
	wanted[name] = true
end
if wanted.play then
	save_("play", true)
end
if wanted.later then
	-- When a new task was read and its card has got small.
	world.run(7)
	save_("later", true)
end
if wanted.top then
	-- The whole map at a slant from above, without roofs one could not look through.
	local low, high
	for _, room in map:GetChildren() do
		local floor = room:FindFirstChild("Floor")
		if floor and floor:IsA("BasePart") then
			local reach = r.Vector3.new(1, 0, 1) * (math.max(floor.Size.X, floor.Size.Z) / 2)
			low = if low then low:Min(floor.Position - reach) else floor.Position - reach
			high = if high then high:Max(floor.Position + reach) else floor.Position + reach
		end
	end
	if low then
		local lids = {}
		for _, item in map:GetDescendants() do
			if item.Name == "Ceiling" and item:IsA("BasePart") then
				lids[item] = item.Transparency
				item.Transparency = 1
			end
		end
		local middle, reach = (low + high) / 2, (high - low).Magnitude / 2
		save_("top", true, r.CFrame.lookAt(middle + r.Vector3.new(0.25, 0.95, 0.9).Unit * (reach * 1.25 + 15), middle), true)
		for item, clear in lids do
			item.Transparency = clear
		end
	end
end
-- The same moments on a phone: phone:play or phone:window:<id>
local function onPhone(run: () -> ())
	wide, tall = 667, 375
	client.touch = "Touch"
	client.rects(wide, tall)
	world.run(0.6)
	run()
	wide, tall = 1280, 720
	client.touch = "Keyboard"
	client.rects(wide, tall)
	world.run(0.6)
end
if wanted["phone:play"] then
	onPhone(function()
		save_("phone:play", true)
	end)
end
for name in wanted do
	-- area:<id>@<quarter turns of the area>
	local wing, turned = name:match("^area:([%w_]+)@?(%d*)$")
	local area = map:FindFirstChild(wing or "")
	local floor = area and area:FindFirstChild("Floor")
	local house = world.system("world/building")
	local home = house and house.House and house:House(wing)
	if home then
		local squares, box = {}, {}
		for z, row in home.plan.rooms do
			for x, letter in row do
				if letter ~= "#" and letter ~= "." then
					local b = box[letter] or { x, z, x, z }
					box[letter] = { math.min(b[1], x), math.min(b[2], z), math.max(b[3], x), math.max(b[4], z) }
					squares[letter] = (squares[letter] or 0) + 1
				end
			end
		end
		local first = nil
		for letter, n in squares do
			first = if not first or n > squares[first] then letter else first
		end
		local b, p = box[first], home.plan
		local plan = {
			low = r.Vector3.new(p.x + (b[1] - 1) * 2, home.y, p.z + (b[2] - 1) * 2),
			high = r.Vector3.new(p.x + b[3] * 2, home.y, p.z + b[4] * 2),
		}
		-- A house is seen from within: its largest room, from one end to the other,
		-- at the height of somebody's eyes, with the lamps on.
		house:Power(wing, "", true)
		local across, deep = plan.high.X - plan.low.X, plan.high.Z - plan.low.Z
		local along = if across > deep then r.Vector3.new(1, 0, 0) else r.Vector3.new(0, 0, 1)
		local middle = (plan.low + plan.high) / 2
		local half = math.max(across, deep) / 2
		local best, open = nil, -1
		-- Where most of the room lies free before the eye, across the whole picture.
		for _, s in { -1, 1 } do
			for _, off in { 0, 0.18, -0.18, 0.34, -0.34 } do
				for _, back in { half - 3, half - 9 } do
					local cross = r.Vector3.new(along.Z, 0, along.X) * math.min(across, deep) * off
					local eye = middle + along * s * back + cross + r.Vector3.new(0, 8.5 - (middle.Y - plan.low.Y), 0)
					local look = r.CFrame.lookAt(eye, middle - along * s * half * 0.4 + r.Vector3.new(0, 5 - (middle.Y - plan.low.Y), 0))
					local far = 0
					for _, angle in { -44, -30, -15, 0, 15, 30, 44 } do
						local hit = world.ray(eye, (look * r.CFrame.Angles(0, math.rad(angle), 0)).LookVector * half * 1.6, nil)
						far += math.min(if hit then (hit.Position - eye).Magnitude else half * 1.6, half)
					end
					if far > open + 2 then
						best, open = look, far
					end
				end
			end
		end
		-- Houses far away are not drawn for a player, so somebody has to be there.
		local root = me.Character.HumanoidRootPart
		local before = root.CFrame
		root.CFrame = r.CFrame.new(middle.X, home.y + 3, middle.Z)
		world.run(1.5)
		save_(name, true, best, true)
		root.CFrame = before
		world.run(0.5)
	elseif floor then
		-- From its entrance, as high as the area is deep allows to see all of it.
		-- Where a house or hedge stands in the way another side shows more.
		local turns = (tonumber(turned) or 0)
		local best, least = nil, math.huge
		-- The floor of a round area is a cylinder that lies on its side.
		local disc = floor.Shape == r.Enum.PartType.Cylinder
		local base = if disc then r.CFrame.new(floor.Position) else floor.CFrame
		for _, more in { 0, 2, 1, 3 } do
			local side = turns + more
			local far = (if side % 2 == 1 and not disc then floor.Size.X else floor.Size.Z) / 2
			local goal = floor.Position + r.Vector3.new(0, 6, 0)
			local frame, hidden = eyes.lift(world, r, base * (r.CFrame.Angles(0, -math.rad(90 * side), 0) * r.Vector3.new(0, 8 + far * 0.35, -far - 16)), goal)
			if hidden < least - 0.1 then
				best, least = frame, hidden
			end
			if hidden < 0.25 then
				break
			end
		end
		save_(name, true, best)
	end
	local id = name:match("window:(.+)$")
	if id then
		for _, w in client.system("ui/dock").windows do
			if w.id == id then
				local function show()
					w:Open()
					world.run(1.2)
					save_(name, true)
					w:Close()
					world.run(0.5)
				end
				if name:match("^phone:") then
					onPhone(show)
				else
					show()
				end
			end
		end
	end
end
for name in wanted do
	local field, step = name:match("^fight:([%w_]+)@?(%d*)$")
	local foes = world.system("npc/foes")
	if field and foes then
		save:Update(me, function(d: any)
			d.arm, d.foes = tonumber(step) or 3, {}
			for _, kind in foes.cfg.kinds do
				d.foes[kind.name] = kind.need
			end
			return true
		end)
		for _, kind in foes.cfg.kinds do
			me:SetAttribute("Open_" .. kind.area, true)
		end
		me:SetAttribute("Rung", #foes.cfg.kinds)
		me:SetAttribute("Arm", tonumber(step) or 3)
		local floor = map:FindFirstChild(field):FindFirstChild("Floor")
		world.move(me, floor.Position + r.Vector3.new(0, 3.5, 0))
		world.run(1)
		local hit = -1
		local duel = require("./duel")(world, me, r, 0, function(special)
			hit = world.now
			client.press(if special then "Special" else "Strike")
			client.press(if special then "Special" else "Strike", true)
		end)
		duel.stay = true
		-- The best moment: a blow lands while an enemy marks the ground.
		for i = 1, 400 do
			duel.step()
			local marked = false
			local human = me.Character:FindFirstChildOfClass("Humanoid")
			human.Health = human.MaxHealth
			for _, f in foes:List() do
				marked = marked or f.area == field and f.state == "warn"
			end
			if i > 12 and (marked and world.now - hit < 0.25 or i > 150 and world.now - hit < 0.25) then
				break
			end
		end
		save_(name, true)
	end
end
for name in wanted do
	local field = name:match("^hunt:([%w_]+)$")
	local hunter = world.system("npc/hunter")
	if field and hunter then
		save:Update(me, function(d: any)
			d.out = {}
			for _, maze in hunter.cfg.mazes do
				d.out[maze.area] = maze.need
			end
			return true
		end)
		for _, maze in hunter.cfg.mazes do
			me:SetAttribute("Open_" .. maze.area, true)
		end
		world.move(me, hunter:Safe(field)[1] + r.Vector3.new(0, 3.3, 0))
		world.run(1)
		local flight = require("./flee")(world, me, r, 0.4, function()
			client.press("Sprint")
		end)
		flight.stay, flight.dare = true, 1
		-- The best moment: it is close behind and the bag is not empty.
		for i = 1, 900 do
			flight.step()
			local close = false
			for _, h in hunter:List() do
				close = close or h.target == me and h.state == "hunt" and (h.at - me.Character.PrimaryPart.Position).Magnitude < 26
			end
			if close and i > 20 and (me:GetAttribute("Carried") or 0) > 0 then
				break
			end
		end
		-- A look over the shoulder.
		for _, h in hunter:List() do
			if h.target == me then
				local here = me.Character.PrimaryPart.Position
				world.move(me, r.CFrame.lookAt(here, r.Vector3.new(h.at.X, here.Y, h.at.Z)))
				world.run(0.1)
			end
		end
		save_(name, true)
	end
end
for name in wanted do
	local id = name:match("^giant:([%w_]+)$")
	local giant = world.system("npc/giant")
	local course = id and giant and world.workspace:FindFirstChild("Map"):FindFirstChild(id)
	if course then
		local list = {}
		while true do
			local step = `Step{#list}_`
			local tile = course:FindFirstChild(step .. "Top") or course:FindFirstChild(step .. "Mover")
			if not tile then
				break
			end
			table.insert(list, tile.CFrame * r.Vector3.new(0, tile.Size.Y / 2 + 3, 0))
		end
		local human = me.Character:FindFirstChildOfClass("Humanoid")
		-- Waits on the third tile until it is close, seen over the shoulder.
		for n = 1, math.min(3, #list) do
			world.move(me, list[n])
			world.run(if n == 1 then 0.6 else 9 / human.WalkSpeed)
		end
		for _ = 1, 200 do
			local gap = me:GetAttribute("GiantGap")
			if gap and gap < 13 then
				break
			end
			world.run(0.05)
		end
		local at = me:GetAttribute("GiantAt")
		local here = me.Character.PrimaryPart.Position
		if at then
			world.move(me, r.CFrame.lookAt(here, r.Vector3.new(at.X, here.Y, at.Z)))
			world.run(0.05)
		end
		save_(name, true)
	end
end
-- From any place to any other, for whoever designs (src/bench.ts).
-- After a scenario they look at what it left behind.
local function glances()
	for name in wanted do
		local text = name:match("eye:([%-%d%._]+)$")
		local n = {}
		for word in (text or ""):gmatch("[^_]+") do
			table.insert(n, tonumber(word) or 0)
		end
		if #n >= 6 then
			local from, to = r.Vector3.new(n[1], n[2], n[3]), r.Vector3.new(n[4], n[5], n[6])
			if n[7] == 1 then
				-- Somebody stands at a place. If it lies on a thing or hangs in the air,
				-- they stand on the ground beside it.
				local grounds = {}
				for turn = 0, 7 do
					local beside = from + r.CFrame.Angles(0, turn * math.pi / 4, 0) * r.Vector3.new(0, -3, 5)
					local ground = world.below(beside, 60)
					table.insert(grounds, if ground then ground.Position.Y else math.huge)
				end
				table.sort(grounds)
				local level = grounds[4]
				if level < math.huge and from.Y - level > 7.5 then
					from = r.Vector3.new(from.X, level + 5.3, from.Z)
				end
				from = eyes.free(world, r, from, to)
			end
			-- Houses far away are not drawn for a player, so somebody has to be there.
			local root = me.Character.HumanoidRootPart
			local before = root.CFrame
			-- A step behind the camera, or one would only see the inside of a head.
			root.CFrame = r.CFrame.new(from - r.CFrame.lookAt(from, to).LookVector * 5)
			world.run(1.2)
			local function show()
				-- Whoever stands right there would fill the whole picture.
				local moved = {}
				for _, p in world.game:GetService("Players"):GetPlayers() do
					local body = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
					if body and (body.Position - from).Magnitude < 4.5 then
						moved[body] = body.CFrame
						body.CFrame -= r.Vector3.new(0, 400, 0)
					end
				end
				save_(name, true, r.CFrame.lookAt(from, to), true)
				for body, at in moved do
					body.CFrame = at
				end
			end
			if name:match("^phone:") then
				onPhone(show)
			else
				show()
			end
			root.CFrame = before
			world.run(0.3)
		end
	end
end
local played = false
for name in wanted do
	played = played or name:match("^act:") ~= nil or name:match("^film:") ~= nil
end
if not played then
	glances()
end
-- front: the first picture with its button. load:<percent>: the picture that stands
-- while the game loads. Both also as phone:front and phone:load:<percent>.
for name in wanted do
	local what, done = name:gsub("^phone:", ""):match("^(%l+):?(%d*)$")
	if what == "front" or what == "load" then
		local menu, loading = client.system("ui/menu"), client.system("ui/loading")
		local function show(shot: () -> ())
			if name:match("^phone:") then
				onPhone(shot)
			else
				shot()
			end
		end
		if what == "front" and menu then
			show(function()
				menu:Title()
				world.run(2.4)
				save_(name, true)
				client.click("PLAY")
				world.run(0.8)
			end)
		elseif what == "load" and loading then
			show(function()
				-- Its own clock slows down towards the end, so it is asked for the share.
				local long = 10
				loading:Show({ seconds = long })
				world.run(-math.log(1 - math.clamp((tonumber(done) or 50) / 100, 0.01, 0.89)) * long / 2.4)
				save_(name, true)
				loading:Hide()
				world.run(1)
			end)
		end
	end
end
-- Close to what players sit in and touch: from the eyes, never from above.
for name in wanted do
	local how, spot, side = name:gsub("^phone:", ""):match("^(%l+):([%w_]+)@?(%-?%d*)$")
	local mark = if how == "seat" or how == "at" or how == "touch" then map:FindFirstChild("Spot_" .. spot, true) else nil
	if mark then
		local root = me.Character.HumanoidRootPart
		local before = root.CFrame
		local story = if how == "touch" then world.system("story/chapters") else nil
		for _, chapter in if story then story.cfg.chapters else {} do
			for i, step in chapter.steps do
				if table.find(step.spots or {}, spot) then
					-- As the group finds this step.
					story.Step = i
					story:Prepare({ step = step, chapter = chapter, done = {}, open = {}, finished = false, code = {}, fresh = false })
				end
			end
		end
		-- Spots hang three studs above the ground, turned like their area.
		root.CFrame = mark.CFrame
		world.run(1.5)
		local eye = mark.Position + r.Vector3.new(0, 1.15, 0)
		local frame = r.CFrame.lookAt(eye, eye + mark.CFrame.Rotation * r.Vector3.new(0, -0.2, -1))
		-- Things a module built while playing stop no ray of the map, a picture they do.
		local around = {}
		for _, part in world.workspace:GetDescendants() do
			if part:IsA("BasePart") and part.Size and part.Position and (part.Transparency or 0) < 0.8 and not part:IsDescendantOf(me.Character) then
				if (part.Position - mark.Position).Magnitude < 14 + part.Size.Magnitude / 2 and part.Size.Magnitude < 60 then
					table.insert(around, part)
				end
			end
		end
		local function stops(from: any, line: any): any
			local hit = world.ray(from, line, nil)
			local near = if hit then (hit.Position - from).Magnitude / line.Magnitude else 1
			for _, part in around do
				local o, d = part.CFrame:PointToObjectSpace(from), part.CFrame:VectorToObjectSpace(line)
				local first, last = 0, 1
				for _, axis in { "X", "Y", "Z" } do
					local half = part.Size[axis] / 2
					if math.abs(d[axis]) < 1e-6 then
						if math.abs(o[axis]) > half then
							first = 2
						end
					else
						local a, b = (-half - o[axis]) / d[axis], (half - o[axis]) / d[axis]
						first, last = math.max(first, math.min(a, b)), math.min(last, math.max(a, b))
					end
				end
				-- What holds the mark itself is the thing one looks at.
				if first > 0 and first <= last then
					near = math.min(near, first)
				end
			end
			return if near < 1 then { Position = from + line * near } else nil
		end
		-- What hangs high is seen from the ground, not by somebody who floats there.
		local function stood(way: any, back: number): any
			local from = eye + way * math.clamp(back - 1, 2, 5) + r.Vector3.new(0, 0.4, 0)
			local ground = world.ray(from, r.Vector3.new(0, -40, 0), nil)
			if ground then
				from = r.Vector3.new(from.X, math.min(from.Y, ground.Position.Y + 4.6), from.Z)
			end
			return r.CFrame.lookAt(from, mark.Position + r.Vector3.new(0, 0.2, 0) - way * 4)
		end
		if how == "seat" then
			-- Screens and levers only live once somebody sits there.
			pcall(world.use, me, mark)
			world.run(1.5)
			local camera = world.workspace.CurrentCamera
			frame = if camera.CameraType == r.Enum.CameraType.Scriptable then camera.CFrame else frame
		elseif tonumber(side) and how ~= "touch" then
			local way = mark.CFrame.Rotation * r.CFrame.Angles(0, -math.rad(tonumber(side) :: number), 0) * r.Vector3.new(0, 0, 1)
			local hit = stops(mark.Position, way * 8)
			local back = if hit then (hit.Position - mark.Position).Magnitude else 8
			frame = stood(way, back)
		else
			-- Free behind the eyes and something close before them: there one stands.
			local best = -math.huge
			local function free(way: any): number
				local hit = stops(mark.Position, way * 12)
				return if hit then (hit.Position - mark.Position).Magnitude else 12
			end
			-- Nobody stands in the air beside a plane or a roof.
			local function floor(way: any, back: number): boolean
				return world.ray(mark.Position + way * math.clamp(back - 1, 2, 5), r.Vector3.new(0, -9, 0), nil) ~= nil
			end
			for i = 0, 15 do
				local way = mark.CFrame.Rotation * r.CFrame.Angles(0, i * math.pi / 8, 0) * r.Vector3.new(0, 0, 1)
				local back = free(way)
				local score = math.min(back, 7) - free(-way) - (if floor(way, back) then 0 else 30)
				if back > 2 and score > best then
					best = score
					frame = stood(way, back)
				end
			end
			-- The mark lies inside of the thing itself: look at it from outside, two
			-- steps away, from the front first.
			for i = 0, if best == -math.huge then 15 else -1 do
				local way = mark.CFrame.Rotation * r.CFrame.Angles(0, i * math.pi / 8, 0) * r.Vector3.new(0, 0, 1)
				local hit = stops(mark.Position + way * 11, way * -11)
				local rim = if hit then (hit.Position - mark.Position):Dot(way) else 11
				local score = -math.min(i, 16 - i) * 0.1 - rim
				if rim < 7 and floor(way, rim + 4) and score > best then
					best = score
					frame = stood(way, 2)
					local from = eye + way * (rim + 3.4)
					frame = r.CFrame.lookAt(r.Vector3.new(from.X, frame.Position.Y, from.Z), mark.Position)
				end
			end
		end
		if how == "touch" then
			-- Buttons belong to what is looked at, so the camera has to be there.
			local asleep = false
			local prompt = client.offer()
			local goal = if prompt then prompt.Parent.CFrame:PointToWorldSpace(prompt:GetAttribute("At") or r.Vector3.zero) else nil
			if goal then
				-- A button that sleeps right now has nothing to show: a picture of the one
				-- next to it under its name would only mislead whoever looks at it.
				local own = (goal - mark.Position).Magnitude
				for _, other in map:GetDescendants() do
					if own > 2.5 and other ~= mark and other:IsA("BasePart") and other.Name:match("^Spot_") and (goal - other.Position).Magnitude < own - 0.5 then
						asleep = true
						break
					end
				end
			end
			if goal then
				-- Somebody turns to what they want, so the picture does as well.
				local flat, best = eye, -math.huge
				-- What lies low is seen from a few steps away, not from straight above.
				local away = math.clamp((eye.Y - goal.Y) * 1.7, 4, 9)
				for i = 0, 15 do
					local face = i * math.pi / 8 - math.rad(tonumber(side) or 0)
					local out = mark.CFrame.Rotation * r.CFrame.Angles(0, face, 0) * r.Vector3.new(0, 0, 1)
					out = (out * r.Vector3.new(1, 0, 1)).Unit
					local from = goal + out * 0.4 + r.Vector3.new(0, 0.3, 0)
					local hit = stops(from, out * (away + 1))
					local free = if hit then (hit.Position - from).Magnitude else away + 1
					-- Free to stand there, and from the front as long as it can be done.
					local score = math.min(free, away) - math.min(i, 16 - i) * 0.35
					if score > best then
						flat, best = goal + out * math.min(away, free), score
					end
				end
				local function apart(a: any, b: any): number
					return ((a - b) * r.Vector3.new(1, 0, 1)).Magnitude
				end
				-- No room around it: somebody stands on the mark and looks there, or
				-- keeps the view into the open when it lies at their feet.
				if apart(flat, goal) < 2 then
					flat = eye
				end
				if apart(flat, goal) >= 1.5 then
					-- What hangs under a roof is seen from the floor below it, not from
					-- above the roof.
					local ground = world.ray(r.Vector3.new(flat.X, goal.Y, flat.Z), r.Vector3.new(0, -20, 0), nil)
					local high = if ground then math.min(eye.Y, math.max(ground.Position.Y + 4.6, goal.Y - 3)) else eye.Y
					frame = r.CFrame.lookAt(r.Vector3.new(flat.X, high, flat.Z), goal:Lerp(r.Vector3.new(goal.X, high, goal.Z), 0.3))
				end
			end
			local function show()
				local camera = world.workspace.CurrentCamera
				camera.CameraType = r.Enum.CameraType.Scriptable
				camera.CFrame = frame
				world.run(0.6)
				save_(name, false, frame, false, true)
				camera.CameraType = r.Enum.CameraType.Custom
			end
			if asleep then
				print(name .. " sleeps, no picture")
			elseif name:match("^phone:") then
				onPhone(show)
			else
				show()
			end
		elseif name:match("^phone:") then
			onPhone(function()
				save_(name, false, frame, true, true)
			end)
		else
			save_(name, false, frame, true, true)
		end
		root.CFrame = before
		world.run(0.5)
	end
end
-- A small vehicle of the garage: before its door, from its seat, from behind.
local garage = client.system("vehicle/garage")
if garage then
	local ride = nil
	for _, one in world.workspace:GetDescendants() do
		if one:IsA("Seat") and one:GetAttribute("Garage") and not one.Occupant then
			ride = one
			break
		end
	end
	if ride and (wanted["drive:door"] or wanted["drive:seat"] or wanted["drive:behind"] or wanted["phone:drive:seat"]) then
		local handle: any = nil
		for _, one in ride.Parent:GetDescendants() do
			handle = if one:IsA("ProximityPrompt") then one.Parent else handle
		end
		local at = ride.CFrame
		world.move(me, r.CFrame.lookAt((at * r.CFrame.new(6, 1.5, 2)).Position, at.Position))
		world.run(1.5)
		if wanted["drive:door"] then
			save_("drive:door", false, r.CFrame.lookAt((at * r.CFrame.new(11, 4.5, -9)).Position, (at * r.CFrame.new(0, 0.6, 0)).Position))
		end
		assert(world.use(me, handle), "Nobody can get in")
		world.run(1.5)
		assert(me.Character:FindFirstChildOfClass("Humanoid").SeatPart == ride, "The door does not lead to the seat")
		for _, way in { "seat", "behind" } do
			garage:View(way)
			world.run(0.8)
			for _, phone in { "", "phone:" } do
				local name = phone .. "drive:" .. way
				if wanted[name] and phone ~= "" then
					onPhone(function()
						save_(name, false, nil, false, way == "seat")
					end)
				elseif wanted[name] then
					save_(name, false, nil, false, way == "seat")
				end
			end
		end
	end
end
-- What players do in games without a launch, taken from their own scenarios.
local acts: { { n: number, film: boolean, times: { number } } } = {}
for name in wanted do
	local kind, nth, tenths = name:match("^(%a+):(%d+)@(%d+)$")
	if kind == "act" or kind == "film" then
		local n, one = tonumber(nth) :: number, nil :: any
		for _, a in acts do
			one = if a.n == n and a.film == (kind == "film") then a else one
		end
		if not one then
			one = { n = n, film = kind == "film", times = {} }
			table.insert(acts, one)
		end
		table.insert(one.times, tonumber(tenths) :: number)
	end
end
local folder = path:match("^(.*)/[^/]*$") or "."
for _, plan in acts do
	local n, times = plan.n, plan.times
	table.sort(times)
	local taken, first = 1, nil :: number?
	-- While a film runs, time passes in small steps and pictures are taken between.
	local function pass(seconds: number)
		if not plan.film or not first then
			world.run(seconds)
			return
		end
		local ends = world.now + seconds
		while world.now < ends - 1e-6 do
			while times[taken] and world.now - (first :: number) >= times[taken] / 10 - 1e-3 do
				save_(`film:{n}@{times[taken]}`, world.workspace.CurrentCamera.CameraType ~= r.Enum.CameraType.Scriptable)
				taken += 1
			end
			world.run(math.min(0.1, ends - world.now))
		end
	end
	local function walk(p: any, goal: any)
		local from = p.Character.PrimaryPart.Position
		local gap = (goal - from) * r.Vector3.new(1, 0, 1)
		if gap.Magnitude < 1 or gap.Magnitude > 400 then
			world.move(p, goal)
			return
		end
		-- Only the last stretch of a long way, nobody films a walk of a minute.
		local far = math.min(gap.Magnitude, 40)
		for i = 1, math.ceil(far / 1.6) do
			local left = math.max(0, far - i * 1.6)
			local at = goal - gap.Unit * left
			world.move(p, r.CFrame.lookAt(at, at + gap.Unit))
			pass(0.1)
		end
	end
	-- Nobody works inside of a table: they stand before it, on the side they come from.
	local function before(p: any, goal: any, stand: any): any
		local prompt = goal:FindFirstChildOfClass("ProximityPrompt")
		local from = p.Character.PrimaryPart.Position
		-- From below their own body, that would be the first thing in the way.
		local floor = world.ray(from - r.Vector3.new(0, 1.6, 0), r.Vector3.new(0, -8, 0), nil)
		local way = (from - goal.Position) * r.Vector3.new(1, 0, 1)
		if not prompt or not floor or way.Magnitude < 1 then
			return stand
		end
		if from.Y < goal.Position.Y + 1 and (from - goal.Position).Magnitude < math.min(prompt.MaxActivationDistance, 6) then
			return from
		end
		local level, reach = floor.Position.Y, math.min(prompt.MaxActivationDistance - 0.5, 6)
		for turn = 0, 6 do
			local side = r.CFrame.Angles(0, (if turn % 2 == 0 then 1 else -1) * math.ceil(turn / 2) * math.pi / 5, 0) * way.Unit
			-- An arm away from it, not on top.
			for far = 2, reach, 0.5 do
				local at = r.Vector3.new(goal.Position.X, level + 3, goal.Position.Z) + side * far
				local free = (at - goal.Position).Magnitude <= reach + 0.5
				for _, edge in { side * -0.9, side * 0.9, r.Vector3.zero } do
					local under = world.ray(at + edge + r.Vector3.new(0, 2, 0), r.Vector3.new(0, -7, 0), nil)
					free = free and under ~= nil and math.abs(under.Position.Y - level) < 0.7
				end
				if free then
					return at
				end
			end
		end
		return stand
	end
	local joined: { [string]: any } = {}
	local spec = serde.decode("json", fs.readFile(process.env.SPEC or folder .. "/../spec.json"))
	-- A place from the bench lies alone, its plan knows the scenarios as well.
	local list = folder .. "/scenarios.json"
	local scenario = (if fs.isFile(list) then serde.decode("json", fs.readFile(list)) else spec.scenarios)[n]
	local find = require("./where")(world, spec.world.rooms, joined)
	local last = 0
	for i, step in scenario.steps do
		if table.find({ "go", "use", "touch" }, step["do"]) then
			last = i
		end
	end
	-- What the player used last, and what its button said then.
	local worked: any, word: string? = nil, nil
	local others = world.game:GetService("Players"):GetPlayers()
	-- All screens share this one world. What one of them puts away when a plane
	-- leaves is still needed by whoever boards after them.
	local known: { [string]: any } = {}
	for _, step in scenario.steps do
		if type(step.at) == "string" and not known[step.at] then
			local ok, goal = pcall(find, step.at)
			known[step.at] = if ok then goal else nil
		end
	end
	for i, step in scenario.steps do
		if i > last then
			break
		end
		local act, p = step["do"], step.who and joined[step.who]
		if act == "join" then
			local people = 0
			for _ in joined do
				people += 1
			end
			joined[step.who] = others[people + 1] or world.join(spawn.CFrame)
			world.run(0.3)
		elseif act == "wait" then
			pass(step.seconds or 1)
		elseif act == "send" then
			world.tell(p, step.at, step.data)
		elseif act == "give" then
			give(world, p, step.attribute, step.value)
		elseif act == "go" or act == "use" or act == "touch" then
			local goal = known[step.at] or find(step.at)
			-- Somebody stands on a thing, but inside of a place that is only marked.
			local marked = not goal.CanCollide and (goal.Transparency or 0) >= 1
			local spot = marked and goal.Name:match("^Spot_") ~= nil
			local stand = goal.Position + r.Vector3.new(0, if spot then 0 else goal.Size.Y / 2 * (if marked then -1 else 1) + 3, 0)
			stand = before(p, goal, stand)
			local look = (goal.Position - stand) * r.Vector3.new(1, 0, 1)
			if plan.film and p == me then
				first = first or world.now
				walk(p, stand)
			end
			world.move(p, if look.Magnitude > 0.5 then r.CFrame.lookAt(stand, stand + look) else stand)
			pass(if i == last then 0.1 else 0.4)
			if act == "use" then
				local button = goal:FindFirstChildOfClass("ProximityPrompt")
				if p == me then
					worked, word = goal, button and button.ActionText
					busy = goal
				end
				if step.seconds then
					world.hold(p, goal, step.seconds, if plan.film then pass else nil)
				else
					world.use(p, goal, if plan.film then pass else nil)
				end
			elseif act == "touch" then
				world.touch(goal, p)
			end
		end
	end
	if plan.film then
		first = first or world.now
		-- Afterwards they go on with whatever the game asks for, like anybody would.
		local crew = crews(world, r)
		local ends = (first :: number) + times[#times] / 10
		local idle = 0
		while world.now < ends do
			local goal = me:GetAttribute("CallAt") or me:GetAttribute("NowAt") or me:GetAttribute("FocusAt") or me:GetAttribute("GoalAt")
			if crew and crew.deck:Aboard(me) then
				crew.help(me, 0.1)
				pass(0.1)
			elseif not goal then
				pass(0.1)
			else
				local here = me.Character.PrimaryPart.Position
				local gap = (goal - here) * r.Vector3.new(1, 0, 1)
				local thing: any, near = nil, 7
				-- What they work at offers the next step: nobody walks away from that.
				local hand = worked and worked:FindFirstChildOfClass("ProximityPrompt")
				local more = hand
					and hand.Enabled
					and hand.ActionText ~= word
					and (worked.Position - here).Magnitude <= hand.MaxActivationDistance
				if more then
					thing, near, gap = worked, 0, r.Vector3.zero
				end
				for _, prompt in if more then {} else world.prompts do
					local part = prompt.Parent
					if part and prompt.Enabled and part:IsA("BasePart") and (part.Position - goal).Magnitude < near then
						thing, near = part, (part.Position - goal).Magnitude
					end
				end
				if gap.Magnitude > 4 then
					local at = here + gap.Unit * 1.6
					world.move(me, r.CFrame.lookAt(at, at + gap.Unit))
					pass(0.1)
				elseif thing and world.now > idle then
					-- Between two tries people look what happened.
					local button = thing:FindFirstChildOfClass("ProximityPrompt")
					worked, word = thing, button and button.ActionText
					world.use(me, thing, pass)
					idle = world.now + 1.2
				else
					pass(0.1)
				end
			end
		end
		pass(math.max(0, times[#times] / 10 - (world.now - (first :: number)) + 0.2))
		world.run(6)
		continue
	end
	local from = world.now
	for _, t in times do
		world.run(math.max(0, t / 10 - (world.now - from)))
		-- A camera of the game shows its own scene, otherwise the usual one follows.
		save_(`act:{n}@{t}`, world.workspace.CurrentCamera.CameraType ~= r.Enum.CameraType.Scriptable)
	end
	world.run(6)
end
if played then
	glances()
end
-- scene:<name>@<tenths>: a scene of the game on its own stage, with its own camera.
local shows = {}
for name in wanted do
	local which, tenths = name:match("^scene:(%w+)@(%d+)$")
	if which then
		shows[which] = shows[which] or {}
		table.insert(shows[which], tonumber(tenths))
	end
end
local stage = client.system("fx/scenes")
local story = world.system("story/chapters")
for which, times in if stage then shows else {} do
	local mark = nil
	for _, chapter in if story then story.cfg.chapters else {} do
		for _, step in chapter.steps do
			if step.scene == which then
				mark = mark or step.stage
			elseif step.close == which then
				mark = mark or step.closeStage
			end
		end
	end
	local won = if story then story.cfg.win or {} else {}
	mark = mark or if won.scene == which then won.stage elseif won.secret == which then won.secretStage else nil
	-- What happens to somebody who is caught happens anywhere, here on the first way of the story.
	for _, chapter in if story and not mark then story.cfg.chapters else {} do
		for _, step in chapter.steps do
			mark = mark or step.stage or step.closeStage or (step.creatureAt or {})[1]
		end
	end
	local part = if mark then map:FindFirstChild("Spot_" .. mark, true) else nil
	local root = me.Character.HumanoidRootPart
	local before = root.CFrame
	local rooms = world.system("world/building")
	if part then
		root.CFrame = part.CFrame
		-- Players got here on foot, so the doors around the stage are open.
		for id, door in if rooms then rooms:Doors() else {} do
			if (door.mark.Position - part.Position).Magnitude < 14 then
				rooms:Unlock(id)
				rooms:Open(id, 0.1)
			end
		end
		world.run(1.5)
	end
	local air = world.system("world/atmosphere")
	local sky = if won.scene == which then won.sky or "" else ""
	if air and sky ~= "" then
		air:Apply(sky)
	end
	stage:Play(which, {
		name = me.DisplayName,
		stage = if part then r.CFrame.new(part.Position) * part.CFrame.Rotation else nil,
		at = root.Position + r.Vector3.new(0, -3, -20),
	})
	table.sort(times)
	local from = world.now
	for _, t in times do
		world.run(math.max(0, t / 10 - (world.now - from)))
		save_(`scene:{which}@{t}`)
	end
	for _ = 1, 120 do
		if me:GetAttribute("Watching") == nil then
			break
		end
		world.run(0.5)
	end
	if rooms then
		rooms:Reset()
	end
	if air and sky ~= "" then
		air:Reset()
	end
	root.CFrame = before
	world.run(0.5)
end
if pad and (wanted.meter or wanted.flight or wanted.outline or wanted.reveal or wanted.after) then
	-- Strong enough to get somewhere.
	local zones = world.system("player/launch").zones_
	local goal = zones[math.min(#zones, tonumber(process.args[5]) or 7)].from
	world.system("player/training").Power = function()
		return goal * 1.6
	end
	world.system("economy/collection"):Drop(me)
	-- TIER=5 shows how a find of that rarity looks, with the odds it really has.
	local want = tonumber(process.env.TIER)
	if want then
		local finds = world.system("economy/collection")
		local zone = math.min(#zones, tonumber(process.args[5]) or 7)
		local first, share = nil, 0
		local total = 0
		for i, k in finds.cfg.kinds do
			if k.zone == zone then
				local w = finds.rules.tiers[k.tier].weight
				total += w
				if first == nil or math.abs(k.tier - want) < math.abs(finds.cfg.kinds[first].tier - want) then
					first, share = i, w
				end
			end
		end
		finds.Pick = function()
			return { kind = first }, math.round(total / share)
		end
	end
	world.move(me, pad.Position + r.Vector3.new(0, 3, 0))
	world.run(0.3)
	world.use(me, pad)
	world.run(1.2)
	if wanted.meter then
		save_("meter", true)
	end
	world.run(0.3)
	client.press("Release")
	until_(function()
		return me:GetAttribute("Flying") == true
	end, 3)
	world.run(tonumber(process.args[6]) or 2.4)
	if wanted.flight then
		save_("flight")
	end
	local gui = me.PlayerGui
	local function odds(): any
		return gui:FindFirstChild("Odds", true)
	end
	until_(function()
		return odds() ~= nil and odds().Parent.Visible
	end, 12)
	world.run(0.9)
	if wanted.outline then
		save_("outline")
	end
	-- Until it shows itself, strong scenes take longer.
	until_(function()
		local name = odds() and odds().Parent:FindFirstChild("Name")
		return not me:GetAttribute("Flying") or not (name and name.Text == "???")
	end, 9)
	world.run(1.1)
	if wanted.reveal then
		save_("reveal")
	end
	until_(function()
		return not me:GetAttribute("Flying")
	end, 12)
	world.run(2.6)
	if wanted.after then
		save_("after", true)
	end
end
-- A picture without the thing that failed to appear would look like a quiet game.
if #world.errors > 0 then
	print(`{#world.errors} errors while playing, the first: {world.errors[1]}`)
end
