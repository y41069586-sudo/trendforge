--!strict
--[[
	Lets whoever develops a game try anything in it and see what happened (Lune):

	  lune run scripts/probe.luau <game.rbxlx> <probe.json> <folder>

	probe.json holds steps like those of a scenario, plus walk, press, click,
	look and film. Nothing is expected here: every step tells what it changed, what appeared,
	what moved, what was heard, printed and warned about. A look writes the scene as
	geometry, src/paint.ts makes a picture of it. The world is the rebuilt server and
	not Roblox: no physics, no collision, no graphics.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local give = require("./give")
local eyes = require("./eye")
local r = emulator.roblox
local V = r.Vector3
local plan = serde.decode("json", fs.readFile(process.args[2]))
local folder = process.args[3]

math.randomseed(plan.seed or 7)
local world = emulator.open(process.args[1], true)
local printed: { string } = {}
world.internal.env.print = function(...)
	local words = {}
	for _, v in { ... } do
		table.insert(words, tostring(v))
	end
	if #printed < 60 then
		table.insert(printed, table.concat(words, " "):sub(1, 200))
	end
end
for _, id in plan.without or {} do
	world.disable(id)
end
world.begin(plan.from)
world.boot()
local root = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local people: { [string]: any }, known: { [string]: number }, first = {}, {}, nil :: string?
local part = require("./where")(world, plan.rooms or {}, people)
local client: any, reader: any = nil, nil
local screen = false
for _, step in plan.steps do
	screen = screen or table.find({ "look", "film", "press", "click" }, step["do"]) ~= nil
end

local function round(n: number): number
	return math.round(n * 10) / 10
end
local function told(v: any): string
	if typeof(v) == "Vector3" then
		return `({round(v.X)}, {round(v.Y)}, {round(v.Z)})`
	elseif typeof(v) == "CFrame" then
		return told(v.Position)
	elseif type(v) == "number" then
		return tostring(math.round(v * 1000) / 1000)
	end
	return tostring(v):sub(1, 80)
end
local function called(node: any): string
	for name, p in people do
		if node == p then
			return name
		end
	end
	if node == root then
		return "Server"
	end
	local names = {}
	while node and node ~= world.workspace do
		local who = nil
		for name, p in people do
			who = if p.Character == node then name else who
		end
		table.insert(names, 1, who or node.Name)
		node = node.Parent
	end
	return table.concat(names, "/")
end

type State = { of: { [any]: { [string]: any } }, at: { [any]: any } }
local shown = { "Transparency", "CanCollide", "Anchored" }
local function state(): State
	local s: State = { of = {}, at = {} }
	local function note(node: any)
		s.of[node] = node:GetAttributes()
	end
	note(root)
	for _, p in people do
		note(p)
		local h = p.Character:FindFirstChildOfClass("Humanoid")
		if h then
			s.of[p].Health, s.of[p].WalkSpeed = h.Health, h.WalkSpeed
		end
	end
	for _, node in world.workspace:GetDescendants() do
		note(node)
		if node:IsA("BasePart") and not node:IsA("Terrain") then
			s.at[node] = node.Position
			for _, key in shown do
				s.of[node]["." .. key] = node[key]
			end
		elseif node:IsA("ProximityPrompt") then
			s.of[node][".Enabled"], s.of[node][".ActionText"] = node.Enabled, node.ActionText
		elseif node:IsA("Light") or node:IsA("ParticleEmitter") then
			s.of[node][".Enabled"] = node.Enabled
		end
	end
	return s
end
local limit = 30
-- Fifty bricks of one wall are one thing that appeared.
local function grouped(nodes: { any }, tell: (any) -> string): { string }
	local counts, order, one = {}, {}, {}
	for _, node in nodes do
		local name = called(node)
		if not counts[name] then
			table.insert(order, name)
			one[name] = node
		end
		counts[name] = (counts[name] or 0) + 1
	end
	local out = {}
	for i, name in order do
		if i > limit then
			table.insert(out, `and {#order - limit} more kinds`)
			break
		end
		table.insert(out, name .. (if counts[name] > 1 then ` x{counts[name]}` else "") .. tell(one[name]))
	end
	return out
end
local function compare(a: State, b: State): any
	local changed, new, gone, moved = {}, {}, {}, {}
	for node, values in b.of do
		local old = a.of[node]
		if not old then
			if b.at[node] then
				table.insert(new, node)
			end
			continue
		end
		local keys = table.clone(old)
		for key in values do
			keys[key] = true
		end
		for key in keys do
			if old[key] ~= values[key] then
				table.insert(changed, `{called(node)}{if key:sub(1, 1) == "." then key else "." .. key}: {told(old[key])} to {told(values[key])}`)
			end
		end
	end
	local bodies = {}
	for _, p in people do
		bodies[p.Character] = p.Character.PrimaryPart
	end
	for node in a.at do
		local now = b.at[node]
		-- A body is where its middle is, not its hand.
		if bodies[node.Parent] and bodies[node.Parent] ~= node then
			continue
		end
		if not now then
			table.insert(gone, node)
		elseif (now - a.at[node]).Magnitude > 0.5 then
			-- What belongs together moves together.
			local whole = node
			while whole.Parent and whole.Parent ~= world.workspace and whole.Parent:IsA("Model") and whole.Parent.Name ~= "Map" do
				whole = whole.Parent
			end
			if not moved[whole] then
				moved[whole] = { node, a.at[node], now }
			end
		end
	end
	table.sort(changed)
	local more = #changed - 40
	while #changed > 40 do
		table.remove(changed)
	end
	if more > 0 then
		table.insert(changed, `and {more} more`)
	end
	local ways = {}
	for whole in moved do
		table.insert(ways, whole)
	end
	return {
		changed = changed,
		appeared = grouped(new, function(n)
			return " at " .. told(n.Position)
		end),
		vanished = grouped(gone, function()
			return ""
		end),
		moved = grouped(ways, function(n)
			return ` {told(moved[n][2])} to {told(moved[n][3])}`
		end),
	}
end

local function place(at: any): any
	if type(at) == "table" then
		return V.new(at[1], at[2], at[3])
	end
	local node = part(at)
	return node.Position
end
local watched: { [string]: { string } } = {}
local function sample()
	for _, what in plan.watch or {} do
		local path, key = what:match("^(.*)%.([%w_]+)$")
		local ok, v = pcall(function(): any
			if path == "Server" then
				return root:GetAttribute(key)
			end
			local p = people[path]
			if p then
				if key == "Position" then
					return p.Character.PrimaryPart.Position
				elseif key == "Health" or key == "WalkSpeed" then
					return p.Character:FindFirstChildOfClass("Humanoid")[key]
				end
				return p:GetAttribute(key)
			end
			local node = part(path)
			if key == "Position" or key == "Transparency" or key == "CanCollide" then
				return node[key]
			end
			return node:GetAttribute(key)
		end)
		watched[what] = watched[what] or {}
		local row = watched[what]
		local text = if ok then told(v) else "not there"
		-- Only what is different from before says something.
		if #row < 60 and (#row == 0 or row[#row]:match("^[%d%.]+s (.*)$") ~= text) then
			table.insert(row, `{round(world.now)}s {text}`)
		end
	end
end
local function run(seconds: number)
	local left = seconds
	while left > 1e-6 do
		local slice = if #(plan.watch or {}) > 0 then math.min(left, 0.25) else left
		world.run(slice)
		sample()
		left -= slice
	end
end
-- Whoever films wants every moment, also those in the middle of a step.
local filming: { every: number, due: number, shoot: () -> () }? = nil
local flow = world.run
function world.run(seconds: number)
	local left = seconds
	while filming and left > 1e-6 do
		local f: any = filming
		local slice = math.min(left, math.max(f.due - world.now, 1 / 60))
		flow(slice)
		left -= slice
		if world.now + 1e-4 >= f.due then
			f.due += f.every
			f.shoot()
		end
	end
	if left > 1e-6 then
		flow(left)
	end
end
local function attach(p: any)
	client = require("./client").attach(world, p, process.env.RISEBRICK_BARE == "1")
	local skin = client.system("world/skin")
	if skin then
		skin.rules.melt = function()
			return nil
		end
	end
	world.run(0.5)
	client.click("PLAY")
	client.settle()
	reader = require("./reader")(world, emulator)
end
-- What stands on the screen of the first player.
local function words(wide: number, tall: number): { string }
	local out = {}
	for _, rect in client.rects(wide, tall, true) do
		if rect.text and rect.text ~= "" and #out < 40 then
			table.insert(out, tostring(rect.text):sub(1, 120))
		end
	end
	return out
end
-- Where the camera is: that of the first player, or one that was put somewhere.
local function view(step: any): (any, number, boolean, any)
	local me = people[first :: string]
	local camera = world.workspace.CurrentCamera
	local frame, fov, inside = camera.CFrame, camera.FieldOfView, false
	local ahead = eyes.facing(me, r)
	if step.from ~= nil then
		frame, fov = r.CFrame.lookAt(place(step.from), place(step.at or first)), 70
	elseif camera.CameraType ~= r.Enum.CameraType.Scriptable then
		if me.CameraMode == r.Enum.CameraMode.LockFirstPerson then
			local eye = me.Character.PrimaryPart.Position + V.new(0, 1.5, 0)
			frame, fov, inside = r.CFrame.lookAt(eye, eye + me.Character.PrimaryPart.CFrame.LookVector * 10), 70, true
		else
			local seen = eyes.follow(world, me, r, me:GetAttribute("StartZoom") or 0, ahead)
			frame, fov, inside = seen.frame, 70, seen.inside == true
		end
	end
	return frame, fov, inside, ahead
end
-- Houses and meshes get their surface only while somebody is there.
local function dressed()
	local skin = client.system("world/skin")
	for _ = 1, 240 do
		if not skin or skin.failed or skin:Waiting() == 0 then
			break
		end
		world.run(0.5)
	end
end
local function look(step: any, n: number): any
	local me = people[first :: string]
	local wide, tall = 1280, 720
	if step.phone then
		wide, tall = 667, 375
		client.touch = "Touch"
		client.rects(wide, tall)
		world.run(0.6)
	end
	dressed()
	local free = step.from ~= nil
	if free then
		local from, to = place(step.from), place(step.at or first)
		local body = me.Character.HumanoidRootPart
		local before = body.CFrame
		if (from - before.Position).Magnitude > 60 then
			world.move(me, from - r.CFrame.lookAt(from, to).LookVector * 5)
			world.run(1.2)
			world.move(me, before)
		end
	end
	local frame, fov, inside, ahead = view(step)
	local file = `{folder}/look-{n}.json`
	reader.write(file, { client = client, wide = wide, tall = tall, frame = frame, fov = fov, ahead = ahead, bare = free, first = inside })
	local seen = words(wide, tall)
	if step.phone then
		client.touch = "Keyboard"
		client.rects(1280, 720)
		world.run(0.6)
	end
	return { file = file, from = told(frame.Position), screen = seen }
end
local function whole(node: any): any
	while node.Parent and node.Parent ~= world.workspace and node.Parent:IsA("Model") and node.Parent.Name ~= "Map" do
		node = node.Parent
	end
	return node
end
-- Many pictures of one moment, and in numbers how everything in it moved: from
-- those one reads whether a thing gathers speed, carries weight and settles.
local function film(step: any, n: number, act: (any) -> ()): any
	dressed()
	local count = step.frames or 6
	local seconds = step.seconds or 1.5
	local began = world.now
	local shots, ways = {}, {}
	local begun: { [any]: any }, last = {}, nil :: any
	local bodies = {}
	for _, p in people do
		bodies[p.Character] = p.Character.PrimaryPart
	end
	local function shoot()
		if #shots >= count then
			return
		end
		client.rects(1280, 720)
		local frame, fov, inside, ahead = view(step)
		local file = `{folder}/film-{n}-{#shots + 1}.json`
		reader.write(file, { client = client, wide = 1280, tall = 720, frame = frame, fov = fov, ahead = ahead, bare = step.from ~= nil, first = inside })
		table.insert(shots, { file = file, at = math.round((world.now - began) * 100) / 100, from = told(frame.Position) })
		for _, node in world.workspace:GetDescendants() do
			if node:IsA("BasePart") and not node:IsA("Terrain") and (not bodies[node.Parent] or bodies[node.Parent] == node) then
				local old = begun[node]
				if not old then
					-- What appears while it is filmed was nowhere before.
					begun[node] = { at = node.CFrame, row = table.create(#shots - 1, 0), turn = table.create(#shots - 1, 0) }
					old = begun[node]
				end
				table.insert(old.row, (node.Position - old.at.Position).Magnitude)
				local _, angle = (old.at:Inverse() * node.CFrame):ToAxisAngle()
				table.insert(old.turn, math.deg(angle))
			end
		end
		last = frame
	end
	shoot()
	local first_, was = begun, last
	filming = { every = seconds / math.max(1, count - 1), due = began + seconds / math.max(1, count - 1), shoot = shoot }
	world.fine = true
	local ok, err = pcall(function()
		if step.during then
			act(step.during)
		end
		while filming and #shots < count do
			world.run(filming.every)
		end
	end)
	filming, world.fine = nil, false
	if not ok then
		error(err, 0)
	end
	-- Of everything that moves as one, the piece that went or turned furthest.
	local far: { [any]: any } = {}
	for node, way in first_ do
		local most, turned = 0, 0
		for i, v in way.row do
			most, turned = math.max(most, v), math.max(turned, way.turn[i])
		end
		if most > 0.2 or turned > 4 then
			local name = whole(node)
			local size = most + turned / 20
			if not far[name] or far[name].size < size then
				far[name] = { size = size, node = node, way = way, most = most, turned = turned }
			end
		end
	end
	local list = {}
	for _, one in far do
		table.insert(list, one)
	end
	table.sort(list, function(a, b)
		return a.size > b.size
	end)
	for i, one in list do
		if i > 8 then
			table.insert(ways, `and {#list - 8} more things`)
			break
		end
		local numbers = {}
		local by, unit = one.way.row, "studs"
		if one.most < 0.5 and one.turned > 4 then
			by, unit = one.way.turn, "degrees"
		end
		for _, v in by do
			table.insert(numbers, tostring(math.round(v * 10) / 10))
		end
		table.insert(ways, `{called(one.node)}: {table.concat(numbers, ", ")} {unit}`)
	end
	return { shots = shots, moved = ways, camera = `{told(was.Position)} to {told(last.Position)}` }
end

-- Where one stands to use a thing: before it, on the side one came from, and not
-- inside of it. Only when that is out of reach right at its middle.
local function beside(p: any, goal: any): any
	local here = p.Character.PrimaryPart.Position
	local way = goal.CFrame:VectorToObjectSpace(here - goal.Position)
	local half = goal.Size / 2
	-- The side of the thing that is nearest to where one comes from.
	local x, z = math.abs(way.X) / half.X, math.abs(way.Z) / half.Z
	local out = if x > z
		then V.new(math.sign(way.X) * (half.X + 2), 0, 0)
		else V.new(0, 0, (if way.Z < 0 then -1 else 1) * (half.Z + 2))
	local at = goal.CFrame:PointToWorldSpace(out)
	local ground = world.workspace:Raycast(V.new(at.X, math.max(at.Y, here.Y) + 2, at.Z), V.new(0, -40, 0))
	at = V.new(at.X, if ground then ground.Position.Y + 3 else here.Y, at.Z)
	local prompt = goal:FindFirstChildOfClass("ProximityPrompt")
	if prompt and (at - goal.Position).Magnitude > prompt.MaxActivationDistance - 0.5 then
		at = goal.Position + V.new(2, 1, 0)
	end
	return r.CFrame.lookAt(at, V.new(goal.Position.X, at.Y, goal.Position.Z) + V.new(0, 0, 1e-3))
end

local rows = {}
local spawn = world.workspace:FindFirstChild("SpawnLocation")
local start = if spawn then spawn.Position + V.new(0, 3, 0) else V.new(0, 5, 0)
local before = state()
for n, step in plan.steps do
	local act = step["do"]
	local row: any = { n = n, step = act .. (if step.who then " " .. step.who else "") .. (if type(step.at) == "string" then " " .. step.at else "") }
	local warned, failed, heard = #world.warnings, #world.errors, if client then #client.sounds else 0
	table.clear(printed)
	local function perform(step: any)
		local act = step["do"]
		local p = step.who and people[step.who]
		if act == "join" then
			assert(not p, step.who .. " is already here")
			people[step.who] = world.join(r.CFrame.new(start), known[step.who])
			known[step.who] = people[step.who].UserId
			first = first or step.who
			if screen and not client then
				attach(people[step.who])
			end
		elseif act == "wait" then
			run(step.seconds or 1)
		elseif act == "look" then
			assert(client, "Somebody has to join before a look")
			row.look = look(step, n)
		elseif act == "film" then
			assert(client, "Somebody has to join before a film")
			row.film = film(step, n, perform)
		elseif act == "press" then
			client.press(step.at)
			run(step.seconds or 0.1)
			client.press(step.at, true)
		elseif act == "click" then
			assert(client.click(step.at), `No button on the screen says "{step.at}". It says: {table.concat(words(1280, 720), " | ")}`)
		else
			assert(p, tostring(step.who) .. " has not joined")
			if act == "leave" then
				world.leave(p)
				people[step.who] = nil
			elseif act == "give" then
				give(world, p, step.attribute, step.value)
				run(0.1)
			elseif act == "send" then
				world.tell(p, step.at, step.data)
				run(0.1)
			elseif act == "hurt" then
				p.Character:FindFirstChildOfClass("Humanoid"):TakeDamage(step.value or 10)
				run(0.1)
			elseif act == "walk" then
				-- Straight ahead at the speed of the player, what stands in the way is told.
				local body = p.Character.PrimaryPart
				local goal = place(step.at)
				goal = V.new(goal.X, body.Position.Y, goal.Z)
				local speed = step.speed or p.Character:FindFirstChildOfClass("Humanoid").WalkSpeed
				local wall = nil
				for _ = 1, 1200 do
					local way = goal - body.Position
					if way.Magnitude < 0.5 or speed <= 0 then
						break
					end
					local far = math.min(way.Magnitude, speed / 10)
					local hit = world.workspace:Raycast(body.Position, way.Unit * (far + 1))
					if hit and hit.Instance.CanCollide and not hit.Instance:IsDescendantOf(p.Character) and not wall then
						wall = `{called(hit.Instance)} at {told(hit.Position)}`
						break
					end
					body.AssemblyLinearVelocity = way.Unit * speed
					world.move(p, r.CFrame.lookAt(body.Position + way.Unit * far, body.Position + way * 2))
					run(0.1)
				end
				body.AssemblyLinearVelocity = V.zero
				row.reached = if wall then "Stopped by " .. wall else told(body.Position)
			else
				local goal = part(step.at)
				if act == "go" then
					world.move(p, goal.Position + V.new(0, goal.Size.Y / 2 + 3, 0))
					run(0.4)
				elseif act == "use" then
					world.move(p, beside(p, goal))
					run(0.2)
					local prompt = goal:FindFirstChildOfClass("ProximityPrompt")
					assert(prompt, step.at .. " has no ProximityPrompt")
					if step.seconds then
						assert(world.hold(p, goal, step.seconds), "The button is not held longer than that")
					else
						assert(world.use(p, goal), `The prompt cannot be used: Enabled {prompt.Enabled}, reach {prompt.MaxActivationDistance}`)
					end
				elseif act == "touch" then
					world.move(p, goal.Position)
					world.touch(goal, p)
				else
					error("There is no step " .. act)
				end
			end
		end
	end
	local ok, err = pcall(function()
		perform(step)
		sample()
	end)
	row.at = round(world.now)
	if not ok then
		row.failed = tostring(err):gsub("^.-probe:%d+: ", ""):sub(1, 400)
	end
	local after = state()
	for key, list in compare(before, after) do
		if #list > 0 then
			row[key] = list
		end
	end
	before = after
	local function since(list: { any }, from: number): { string }?
		local out = {}
		for i = from + 1, math.min(#list, from + 8) do
			table.insert(out, tostring(list[i]):sub(1, 500))
		end
		return if #out > 0 then out else nil
	end
	row.warnings, row.errors = since(world.warnings, warned), since(world.errors, failed)
	if #printed > 0 then
		row.printed = table.clone(printed)
	end
	if client and #client.sounds > heard then
		row.sounds = #client.sounds - heard
	end
	table.insert(rows, row)
	-- After an error of the game itself everything later is a consequence.
	if #world.errors > failed then
		break
	end
end
local out: any = { steps = rows, watched = watched }
if client then
	out.screen = words(1280, 720)
	out.keys = {}
	for name in client.bindings do
		table.insert(out.keys, name)
	end
end
fs.writeFile(folder .. "/probe-result.json", serde.encode("json", out))
