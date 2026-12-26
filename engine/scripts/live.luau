--!strict
--[[
	Reads every visible part of a RUNNING game (Lune) for pictures: what the server
	builds after the start, like stations and the finds of its players, is there.

	  lune run scripts/live.luau <game.rbxlx> <geometry.json> [players] [moments]

	Same form as scripts/geometry.luau. Pens are filled with finds of the game, the
	later a player joined the fewer. Moments, separated by commas, also run the
	client of the first player and write <geometry>-<moment>.json with the camera,
	the people and everything on the screen (1280 x 720):
	  play  meter  flight  outline  reveal  after  window:<id>  area:<id>@<turn>
	  top: the whole map from above  phone:play  phone:window:<id>: a small phone
	  scene:<name>@<tenths>: a scene somebody wrote for this game.
	  act:<n>@<tenths>: plays scenario n of the game up to its last action and
	  shows what the first player sees so many tenths of a second later
	Colours of the sky are in `air`. Roblox computes light, labels and avatars
	itself, so a picture made from this is a preview, never a screenshot.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local eyes = require("./eye")

local path, target = process.args[1], process.args[2]
assert(path and target, "Pass a place and an output file")
local count = tonumber(process.args[3]) or 3
local world = emulator.open(path)
world.boot()
local spawn = world.workspace:FindFirstChild("SpawnLocation")
for i = 1, count do
	world.join(spawn.CFrame + emulator.roblox.Vector3.new(i * 5, 3, 0))
	world.run(0.5)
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
world.run(2)

local function round(n: number): number
	return math.round(n * 1e4) / 1e4
end
-- A lamp in a part: color, how far it reaches, how bright it is.
local function lamp(item: any): any
	local light = item:FindFirstChildWhichIsA("PointLight")
	if not light or light.Enabled == false then
		return nil
	end
	return { color = light.Color:ToHex(), range = light.Range, bright = light.Brightness, shadows = light.Shadows }
end
local function pose(cf: any): { number }
	local out = {}
	for i, n in { cf:GetComponents() } do
		out[i] = round(n)
	end
	return out
end
local client: any = nil
-- The points of a sculpted mesh, moved to the size of a cube from -0.5 to 0.5.
local function drawing(id: number): any
	local shape = client.meshes[id]
	local far = emulator.roblox.Vector3.new(0.01, 0.01, 0.01)
	for _, v in shape.points do
		far = far:Max(emulator.roblox.Vector3.new(math.abs(v.X), math.abs(v.Y), math.abs(v.Z)))
	end
	local out = { at = {}, normal = {}, color = {}, faces = {} }
	local function add(list: { number }, a: number, b: number, c: number)
		table.insert(list, math.round(a * 1e4) / 1e4)
		table.insert(list, math.round(b * 1e4) / 1e4)
		table.insert(list, math.round(c * 1e4) / 1e4)
	end
	for n, v in shape.points do
		add(out.at, v.X / far.X / 2, v.Y / far.Y / 2, v.Z / far.Z / 2)
		add(out.normal, shape.normals[n].X, shape.normals[n].Y, shape.normals[n].Z)
		add(out.color, shape.colors[n].R, shape.colors[n].G, shape.colors[n].B)
	end
	for _, f in shape.faces do
		add(out.faces, f[1] - 1, f[2] - 1, f[3] - 1)
	end
	return out
end
local map = world.workspace:FindFirstChild("Map")
local people: { [string]: boolean } = {}
for _, p in world.game:GetService("Players"):GetPlayers() do
	people[p.Name] = true
end
local function shape(item: any): string?
	local mesh = item:FindFirstChildWhichIsA("SpecialMesh")
	if mesh then
		return "Egg"
	elseif item:IsA("Part") and item.Shape.Name ~= "Block" then
		return item.Shape.Name
	end
	return nil
end
local named: { [any]: number }, counted: { [string]: number } = {}, {}
local function number(name: string): number
	counted[name] = (counted[name] or 0) + 1
	return counted[name]
end
-- What the client added to the world is only there for one player.
local function read(): ({ any }, { any }, { any })
	local parts, bodies, tags, lights = {}, {}, {}, {}
	for _, item in world.workspace:GetDescendants() do
		if item:IsA("BillboardGui") and item.Enabled then
			local on = item.Adornee or item.Parent
			local lines = {}
			for _, l in item:GetDescendants() do
				if l:IsA("TextLabel") and l.Visible and l.Text ~= "" then
					table.insert(lines, { text = l.Text, color = l.TextColor3:ToHex() })
				end
			end
			if on and on:IsA("BasePart") and #lines > 0 then
				local at = on.Position + item.StudsOffset + item.StudsOffsetWorldSpace
				table.insert(tags, { at = { round(at.X), round(at.Y), round(at.Z) }, lines = lines, w = item.Size.X.Scale, h = item.Size.Y.Scale, pixels = { item.Size.X.Offset, item.Size.Y.Offset }, far = item.MaxDistance })
			end
			continue
		end
		local clear = if item:IsA("BasePart") then 1 - (1 - item.Transparency) * (1 - (item.LocalTransparencyModifier or 0)) else 0
		if not item:IsA("BasePart") or item:IsA("Terrain") or clear >= 1 and not item:FindFirstChildWhichIsA("SurfaceGui") then
			-- A lamp nobody sees still lights what stands around it.
			local light = if item:IsA("BasePart") then lamp(item) else nil
			if light and light.bright > 0 then
				table.insert(lights, { cframe = pose(item.CFrame), lamp = light })
			end
			continue
		end
		local owner = item.Parent
		local body, dark = false, false
		-- Outside of the map the model that stands in the world, like a car.
		local thing = nil
		local inner = nil
		while owner and owner.Parent ~= map do
			if owner.Parent == world.workspace and owner ~= map then
				-- A folder is no thing, what lies in it is. Three planes are three things.
				local own = if inner and owner:IsA("Folder") then inner else owner
				named[own] = named[own] or number(own.Name)
				thing = `{own.Name}#{named[own]}`
			end
			inner = owner
			body = body or people[owner.Name] == true and owner.Parent == world.workspace
			local edge = owner:FindFirstChildOfClass("Highlight")
			dark = dark or edge ~= nil and (edge.FillTransparency or 0.5) < 0.5
			owner = owner.Parent
		end
		if body then
			if item.Name == "HumanoidRootPart" then
				table.insert(bodies, pose(item.CFrame))
			end
			-- What they hold belongs to the game, the avatar comes from Roblox.
			if item.Parent.Name ~= "Weapon" then
				continue
			end
		end
		local color = item.Color or emulator.roblox.Color3.new(1, 1, 1)
		local face = item:FindFirstChildWhichIsA("SurfaceGui")
		local label = if face then face:FindFirstChildWhichIsA("TextLabel", true) else nil
		table.insert(parts, {
			room = if owner then owner.Name else "",
			thing = thing,
			name = item.Name,
			size = { round(item.Size.X), round(item.Size.Y), round(item.Size.Z) },
			cframe = pose(item.CFrame),
			color = if dark then { 0, 0, 0 } else { round(color.R), round(color.G), round(color.B) },
			material = if dark then "Neon" else item.Material.Name,
			clear = if clear > 0 then round(clear) else nil,
			collide = item.CanCollide,
			lit = if item.CastShadow == false then true else nil,
			sign = if label then label.Text else nil,
			ink = if label then label.TextColor3:ToHex() else nil,
			shape = shape(item),
			drawn = item:GetAttribute("Drawn"),
			lamp = lamp(item),
			relief = item:GetAttribute("Relief"),
		})
	end
	return parts, bodies, tags, lights
end
if not process.args[4] then
	local parts = read()
	fs.writeFile(target, serde.encode("json", { parts = parts }))
	print(`{#parts} parts`)
	return
end

local r = emulator.roblox
local me = world.game:GetService("Players"):GetPlayers()[1]
-- Sculpted figures are drawn as they are. Everything else keeps its parts, the
-- calculated skins over them would only cost time here.
client = require("./client").attach(world, me)
local skin = client.system("world/skin")
if skin then
	skin.rules.melt = function()
		return nil
	end
end
world.run(1)
client.click("PLAY")
client.settle()
world.run(3)
local zoom = me:GetAttribute("StartZoom") or 0
local ahead = eyes.facing(me, r)
-- Screen of the picture, a phone is held sideways.
local wide, tall = 1280, 720
local function save_(name: string, free: boolean?, from: any?, bare: boolean?)
	local parts, bodies, tags, lights = read()
	local drawings = {}
	for _, p in parts do
		if p.drawn and not drawings[tostring(p.drawn)] then
			drawings[tostring(p.drawn)] = drawing(p.drawn)
		end
	end
	local screen = if bare then {} else client.rects(wide, tall, true)
	for _, rect in screen do
		for _, p in if rect.picture then rect.picture.parts else {} do
			if p.drawn and not drawings[tostring(p.drawn)] then
				drawings[tostring(p.drawn)] = drawing(p.drawn)
			end
		end
	end
	local camera = world.workspace.CurrentCamera
	local frame, fov = camera.CFrame, camera.FieldOfView
	if free then
		frame, fov = eyes.follow(world, me, r, zoom, ahead).frame, 70
	end
	frame = from or frame
	local light = world.game:GetService("Lighting")
	local air = light:FindFirstChildOfClass("Atmosphere")
	local grade = light:FindFirstChildOfClass("ColorCorrectionEffect")
	fs.writeFile(target:gsub("%.json$", "") .. "-" .. name:gsub("[:@]", "-") .. ".json", serde.encode("json", {
		parts = parts,
		drawings = if next(drawings) then drawings else nil,
		people = bodies,
		tags = if bare then {} else tags,
		lights = lights,
		view = { wide, tall },
		ahead = { ahead.X, ahead.Z },
		camera = { at = pose(frame), fov = fov },
		air = { color = if air then air.Color:ToHex() else "79c8ff", clock = light.ClockTime, saturation = grade and grade.Saturation or 0, exposure = light.ExposureCompensation, contrast = grade and grade.Contrast or 0,
			-- How far shadows are open, measured against the colour of the air.
			open = if air then (light.OutdoorAmbient.R + light.OutdoorAmbient.G + light.OutdoorAmbient.B) / math.max(0.05, air.Color.R + air.Color.G + air.Color.B) else nil },
		screen = screen,
	}))
	print(name, #parts)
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
	client.rects(wide, tall)
	world.run(0.6)
	run()
	wide, tall = 1280, 720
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
-- What players do in games without a launch, taken from their own scenarios.
local acts: { [number]: { number } } = {}
for name in wanted do
	local nth, tenths = name:match("^act:(%d+)@(%d+)$")
	if nth then
		local n = tonumber(nth) :: number
		acts[n] = acts[n] or {}
		table.insert(acts[n], tonumber(tenths) :: number)
	end
end
local folder = path:match("^(.*)/[^/]*$") or "."
for n, times in acts do
	local scenario = serde.decode("json", fs.readFile(folder .. "/scenarios.json"))[n]
	local joined: { [string]: any } = {}
	local spec = serde.decode("json", fs.readFile(process.env.SPEC or folder .. "/../spec.json"))
	local find = require("./where")(world, spec.world.rooms, joined)
	local last = 0
	for i, step in scenario.steps do
		if table.find({ "go", "use", "touch" }, step["do"]) then
			last = i
		end
	end
	local others = world.game:GetService("Players"):GetPlayers()
	for i, step in scenario.steps do
		if i > last then
			break
		end
		local act, p = step["do"], step.who and joined[step.who]
		if act == "join" then
			local taken = 0
			for _ in joined do
				taken += 1
			end
			joined[step.who] = others[taken + 1] or world.join(spawn.CFrame)
			world.run(0.3)
		elseif act == "wait" then
			world.run(step.seconds or 1)
		elseif act == "give" and step.attribute == "Coins" then
			world.system("economy/currency"):Earn(p, "Coins", step.value)
		elseif act == "go" or act == "use" or act == "touch" then
			local goal = find(step.at)
			-- Somebody stands on a thing, but inside of a place that is only marked.
			local marked = not goal.CanCollide and (goal.Transparency or 0) >= 1
			local spot = marked and goal.Name:match("^Spot_") ~= nil
			world.move(p, goal.Position + r.Vector3.new(0, if spot then 0 else goal.Size.Y / 2 * (if marked then -1 else 1) + 3, 0))
			world.run(if i == last then 0.1 else 0.4)
			if act == "use" then
				world.use(p, goal)
			elseif act == "touch" then
				world.touch(goal, p)
			end
		end
	end
	table.sort(times)
	local from = world.now
	for _, t in times do
		world.run(math.max(0, t / 10 - (world.now - from)))
		-- A camera of the game shows its own scene, otherwise the usual one follows.
		save_(`act:{n}@{t}`, world.workspace.CurrentCamera.CameraType ~= r.Enum.CameraType.Scriptable)
	end
	world.run(6)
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
