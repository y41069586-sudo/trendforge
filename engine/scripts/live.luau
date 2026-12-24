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
	  act:<n>@<tenths>: plays scenario n of the game up to its last action and
	  shows what the first player sees so many tenths of a second later
	Colours of the sky are in `air`. Roblox computes light, labels and avatars
	itself, so a picture made from this is a preview, never a screenshot.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")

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
-- What the client added to the world is only there for one player.
local function read(): ({ any }, { any }, { any })
	local parts, bodies, tags = {}, {}, {}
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
				local at = on.Position + item.StudsOffset
				table.insert(tags, { at = { round(at.X), round(at.Y), round(at.Z) }, lines = lines, w = item.Size.X.Scale, h = item.Size.Y.Scale, pixels = { item.Size.X.Offset, item.Size.Y.Offset }, far = item.MaxDistance })
			end
			continue
		end
		if not item:IsA("BasePart") or item:IsA("Terrain") or item.Transparency >= 1 and not item:FindFirstChildWhichIsA("SurfaceGui") then
			continue
		end
		local owner = item.Parent
		local body, dark = false, false
		while owner and owner.Parent ~= map do
			body = body or people[owner.Name] == true and owner.Parent == world.workspace
			local edge = owner:FindFirstChildOfClass("Highlight")
			dark = dark or edge ~= nil and (edge.FillTransparency or 0.5) < 0.5
			owner = owner.Parent
		end
		if body then
			if item.Name == "HumanoidRootPart" then
				table.insert(bodies, pose(item.CFrame))
			end
			continue
		end
		local color = item.Color
		local face = item:FindFirstChildWhichIsA("SurfaceGui")
		local label = if face then face:FindFirstChildWhichIsA("TextLabel", true) else nil
		table.insert(parts, {
			room = if owner then owner.Name else "",
			name = item.Name,
			size = { round(item.Size.X), round(item.Size.Y), round(item.Size.Z) },
			cframe = pose(item.CFrame),
			color = if dark then { 0, 0, 0 } else { round(color.R), round(color.G), round(color.B) },
			material = if dark then "Neon" else item.Material.Name,
			clear = if item.Transparency > 0 then round(item.Transparency) else nil,
			collide = item.CanCollide,
			lit = if item.CastShadow == false then true else nil,
			sign = if label then label.Text else nil,
			ink = if label then label.TextColor3:ToHex() else nil,
			shape = shape(item),
			lamp = lamp(item),
			relief = item:GetAttribute("Relief"),
		})
	end
	return parts, bodies, tags
end
if not process.args[4] then
	local parts = read()
	fs.writeFile(target, serde.encode("json", { parts = parts }))
	print(`{#parts} parts`)
	return
end

local r = emulator.roblox
local me = world.game:GetService("Players"):GetPlayers()[1]
-- Without meshes: the smooth skin of a model hides its parts, a picture needs them.
local client = require("./client").attach(world, me, true)
world.run(1)
client.click("PLAY")
client.settle()
world.run(3)
local zoom = me:GetAttribute("StartZoom") or 0
local function save_(name: string, free: boolean?, from: any?)
	local parts, bodies, tags = read()
	local camera = world.workspace.CurrentCamera
	local frame, fov = camera.CFrame, camera.FieldOfView
	if free then
		-- Where the usual camera follows: behind the player and a little above.
		local root = me.Character.PrimaryPart.Position
		-- A game that starts further out is seen from there.
		local far = math.max(1, zoom / 21)
		frame, fov = r.CFrame.lookAt(root + r.Vector3.new(4, 9, 19) * far, root + r.Vector3.new(0, 3, -14)), 70
	end
	frame = from or frame
	local light = world.game:GetService("Lighting")
	local air = light:FindFirstChildOfClass("Atmosphere")
	local grade = light:FindFirstChildOfClass("ColorCorrectionEffect")
	fs.writeFile(target:gsub("%.json$", "") .. "-" .. name:gsub("[:@]", "-") .. ".json", serde.encode("json", {
		parts = parts,
		people = bodies,
		tags = tags,
		camera = { at = pose(frame), fov = fov },
		air = { color = if air then air.Color:ToHex() else "79c8ff", clock = light.ClockTime, saturation = grade and grade.Saturation or 0, exposure = light.ExposureCompensation, contrast = grade and grade.Contrast or 0 },
		screen = client.rects(1280, 720, true),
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
for name in wanted do
	-- area:<id>@<quarter turns of the area>
	local wing, turned = name:match("^area:([%w_]+)@?(%d*)$")
	local area = map:FindFirstChild(wing or "")
	local floor = area and area:FindFirstChild("Floor")
	if floor then
		-- From its entrance, as high as the area is deep allows to see all of it.
		local far = (if tonumber(turned) and tonumber(turned) % 2 == 1 then floor.Size.X else floor.Size.Z) / 2
		save_(name, true, r.CFrame.lookAt(floor.CFrame * (r.CFrame.Angles(0, -math.rad(90 * (tonumber(turned) or 0)), 0) * r.Vector3.new(0, 8 + far * 0.35, -far - 16)), floor.Position + r.Vector3.new(0, 6, 0)))
	end
	local id = name:match("^window:(.+)$")
	if id then
		for _, w in client.system("ui/dock").windows do
			if w.id == id then
				w:Open()
				world.run(1.2)
				save_(name, true)
				w:Close()
				world.run(0.5)
			end
		end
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
	local spec = serde.decode("json", fs.readFile(folder .. "/../spec.json"))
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
			world.move(p, goal.Position + r.Vector3.new(0, goal.Size.Y / 2 + 3, 0))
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
