--!strict
-- Runs the client code of any exported game for one player: every system starts,
-- the title screen can be left, all places are visited, bound keys are pressed
-- and the interface is measured on a phone and a desktop screen.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local findings: { string } = {}
local function complain(text: string)
	if #findings < 12 and not table.find(findings, text) then
		table.insert(findings, text)
	end
end
local function settled(when: string)
	assert(#world.errors == 0, when .. ": " .. tostring(world.errors[1]))
	for _, line in world.warnings do
		-- Services that are missing offline may say so, everything else is a bug.
		local offline = line:find("lookup unavailable", 1, true) or line:find("release unconfirmed", 1, true)
		assert(offline, when .. ": " .. line)
	end
end

local screens = {
	-- Safe area of a small phone in landscape, and a laptop window.
	{ name = "phone", w = 667, h = 375 },
	{ name = "desktop", w = 1280, h = 720 },
}
local widest, texts = 0, 0
-- Average width of a letter against the text size, wider than usual fonts only.
local wide: { [string]: number } = {
	Arcade = 1,
	Michroma = 0.72,
	Code = 0.55,
	SpecialElite = 0.55,
	LuckiestGuy = 0.56,
	FredokaOne = 0.53,
}
-- Interfaces that share the screen may not cover each other or leave it.
local function measure(client: any, when: string)
	for _, s in screens do
		local solid = {}
		for _, b in client.rects(s.w, s.h) do
			if b.name:find(".Skin", 1, true) then
				-- Relief and light, nothing to read or press.
				continue
			end
			local words = b.text ~= "" and b.textClear < 0.9
			if not words and (b.clear > 0.85 or b.w >= s.w * 0.95 and b.h >= s.h * 0.8) then
				continue
			end
			if words then
				texts += 1
				-- Scaled words take what fits: the best of one line, two lines and so on.
				local fits = b.h * 0.42
				for lines = 1, 6 do
					fits = math.max(fits, math.min(b.h / (lines * 1.2), b.w * lines / math.max(1, utf8.len(b.text) or 1) / (wide[b.bold] or 0.5) * 0.95))
				end
				local size = if b.scaled then math.min(b.maxText, math.max(b.minText, fits)) else b.textSize
				if size < 12 then
					complain(`{b.name} has text below 12 pixels on a {s.name}`)
				end
				-- Rough width of a bold line, wrapped over the lines that fit.
				local lines = math.max(1, math.floor(b.h / (size * 1.2)))
				local smallest = if b.scaled then math.max(b.minText, 9) else size
				local room = if b.scaled then math.max(1, math.floor(b.h / (smallest * 1.15))) else lines
				if utf8.len(b.text) * smallest * (wide[b.bold] or 0.5) > b.w * room * 1.05 then
					complain(`{b.name} cannot show "{b.text:sub(1, 30)}" on a {s.name}`)
				end
			end
			-- Roblox puts its jump button into this corner of every small phone. An
			-- open window lies above it, nobody jumps while buying.
			if s.name == "phone" and b.class:match("Button$") and b.name:match("^Dock") and not b.name:match("^Dock%.Window") and not b.scrolled and b.x + b.w > s.w - 92 and b.y + b.h > s.h - 87 and b.x < s.w - 28 and b.y < s.h - 23 then
				complain(`{b.name} lies under the jump button of a phone`)
			end
			-- And its stick into the other one.
			if s.name == "phone" and b.name:match("^Status") and b.x < 124 and b.y + b.h > s.h - 124 then
				complain(`{b.name} lies under the stick of a phone`)
			end
			local tall = not b.scrolled and (b.y < -2 or b.y + b.h > s.h + 2)
			if tall or not b.scrolled and (b.x < -2 or b.x + b.w > s.w + 2) then
				complain(`{b.name} leaves the {s.name} screen {when}`)
			end
			if not b.scrolled then
				table.insert(solid, b)
			end
		end
		widest = math.max(widest, #solid)
		for n, a in solid do
			for m = n + 1, #solid do
				local b = solid[m]
				-- The plates of the status lie on one screen and still beside each other.
				local part = if a.name:match("^Status%.") and b.name:match("^Status%.") then "^[^.]+%.[^.]+" else "^[^.]+"
				local top = a.name:match(part)
				if top == b.name:match(part) or math.abs(a.layer - b.layer) >= 900 then
					continue
				end
				local w = math.min(a.x + a.w, b.x + b.w) - math.max(a.x, b.x)
				local h = math.min(a.y + a.h, b.y + b.h) - math.max(a.y, b.y)
				if w > 3 and h > 3 then
					complain(`{a.name} and {b.name} overlap on a {s.name} {when}`)
				end
			end
		end
	end
end

world.boot()
settled("start")
local p = world.join(spawn)
local client = clients.attach(world, p, process.args[2] == "no-meshes")
world.run(1)
settled("client start")
measure(client, "on the title screen")
-- Whoever reads the title for a while is not talked over.
world.run(6)
client.settle()
measure(client, "on the title screen after a while")
local subtitles = p.PlayerGui:FindFirstChild("Voice")
if subtitles and subtitles.Enabled and p:GetAttribute("RisebrickTitle") == true then
	complain("Somebody speaks across the title screen")
end
world.enter({ p })
world.run(1)
settled("ready")
if client.click("PLAY") then
	assert(p:GetAttribute("RisebrickTitle") == false, "PLAY does not start the game")
end
client.settle()
world.run(2)
settled("play")
measure(client, "while playing")
local map = world.workspace:FindFirstChild("Map")
local places = 0
for _, room in if map then map:GetChildren() else {} do
	local point = room:FindFirstChild("Waypoint")
	if point and places < 24 then
		world.move(p, point.CFrame)
		world.run(0.5)
		places += 1
	end
end
settled("walk")
measure(client, "after walking")
-- Whatever a player uses should answer with a sound or an effect.
local feel = client.system("fx/feel")
local cues = 0
if feel then
	feel.Played:Connect(function()
		cues += 1
	end)
	-- A plate that opens a window answers with the window and its sound.
	feel.Said:Connect(function(kind)
		cues += if kind == "open" then 1 else 0
	end)
end
local used, answered = 0, 0
-- One of every kind first, so rare things are never left out.
local kinds: { [string]: number } = {}
local queue: { any } = {}
for _, prompt in world.prompts do
	if prompt.Parent then
		local kind = prompt.ActionText:gsub("%d+", "#")
		kinds[kind] = (kinds[kind] or 0) + 1
		if kinds[kind] <= 3 then
			table.insert(queue, { kinds[kind], #queue, prompt })
		end
	end
end
table.sort(queue, function(a, b)
	return if a[1] == b[1] then a[2] < b[2] else a[1] < b[1]
end)
local silent: { string } = {}
for _, item in queue do
	local prompt = item[3]
	local part = prompt.Parent
	if used >= 40 or not part or not prompt.Enabled or not part:IsA("BasePart") then
		continue
	end
	world.move(p, part.Position + r.Vector3.new(1, 1, 1))
	world.run(0.2)
	local before = cues
	if world.use(p, part) then
		used += 1
		world.run(0.4)
		if cues > before then
			answered += 1
		else
			table.insert(silent, part:GetFullName())
		end
	end
end
settled("prompts")
measure(client, "after using things")
if feel then
	local server = world.system("fx/feel")
	local names = {}
	for name in feel.rules.cues do
		table.insert(names, name)
	end
	table.sort(names)
	for _, name in names do
		local before = cues
		local sounds = #client.sounds
		server:Cue(p, name, { text = "+1" })
		world.run(0.8)
		if cues == before or feel.cfg.effects > 0 and #client.sounds == sounds then
			complain(`The cue {name} does not reach the player`)
		end
	end
	settled("cues")
	-- Two sentences at once: both stand there, one below the other, long enough to read.
	-- In a hiding place it stays quiet on purpose, so they climb out first.
	local cupboard = world.system("world/hiding")
	if cupboard then
		cupboard:Expose(p)
	end
	world.run(3)
	local here = p.Character.PrimaryPart.Position
	local words = { "You let the lantern fall into the well", "Something down there picked it up" }
	for _, text in words do
		server:Cue(p, "step", { text = text, at = here })
	end
	world.run(1.2)
	local rows: { [string]: number } = {}
	for _, item in p.PlayerGui:GetDescendants() do
		if item:IsA("TextLabel") and table.find(words, item.Text) and item.TextTransparency < 0.3 then
			rows[item.Text] = item.Parent.SizeOffset.Y
		end
	end
	if not rows[words[1]] or not rows[words[2]] then
		complain("A sentence is gone before anybody read it")
	elseif math.abs(rows[words[1]] - rows[words[2]]) < 1 then
		complain("Two sentences lie on each other")
	end
	world.run(3)
	if answered < used then
		complain(`{used - answered} of {used} things give no feedback when used ({table.concat(silent, ", ")}). Create prompts with world/triggers`)
	end
end
if process.args[2] and not process.args[3] then
	-- Hands the interface to a preview.
	local phone = process.args[2] == "phone"
	print("RISEBRICK_SCREEN " .. serde.encode("json", client.rects(if phone then 667 else 1280, if phone then 375 else 720, true)))
end
-- A thing that tears loose right before the camera turns to glass and comes back.
local shapes = client.system("world/models")
local board = shapes and next(shapes.book)
if shapes and board then
	local head = p.Character.PrimaryPart.Position + r.Vector3.new(0, 1.5, 0)
	local eye = head + r.Vector3.new(0, 4, 12)
	local thing = shapes:Make(board, { plain = true })
	thing:PivotTo(r.CFrame.new(head:Lerp(eye, 0.5)))
	thing.Parent = world.workspace
	shapes:Loose(thing)
	local function clear(): number
		local n = 0
		for _, part in thing:GetDescendants() do
			n += if part:IsA("BasePart") and part.LocalTransparencyModifier > 0.5 then 1 else 0
		end
		return n
	end
	-- From the middle of any of its parts it stands in the way.
	local one = thing:FindFirstChild("P1", true)
	shapes:Clear(head, head + (one.Position - head) * 2, p.Character)
	if clear() == 0 then
		complain(`A loose {board} hides players from their own camera`)
	end
	shapes:Clear(head, head + (head - one.Position), p.Character)
	if clear() > 0 then
		complain(`A loose {board} stays glass`)
	end
	-- What they ride or wear is welded to them and stays as solid as they are.
	local joint = world.internal.env.Instance.new("WeldConstraint")
	joint.Part0, joint.Part1 = p.Character.PrimaryPart, thing.PrimaryPart
	joint.Parent = thing
	shapes:Clear(head, head + (one.Position - head) * 2, p.Character)
	if clear() > 0 then
		complain(`Their own {board} turns to glass around whoever rides it`)
	end
	thing:Destroy()
end
-- Every button moves and speaks when it is pressed, and is large enough for a
-- thumb. Frightening games keep their windows without colour.
local style = client.system("ui/style")
local said: { string } = {}
if feel then
	feel.Said:Connect(function(kind)
		table.insert(said, kind)
	end)
end
local pressed = 0
local function hold(root: any, when: string)
	for _, node in root:GetDescendants() do
		if not node:IsA("GuiButton") or not node.Parent then
			continue
		end
		if node.Text == "" and node.BackgroundTransparency == 1 then
			-- An invisible area for taps.
			continue
		end
		if not node:GetAttribute("Styled") then
			complain(`The button {node.Name} {when} does not use ui/style`)
			continue
		end
		local act = node:GetAttribute("Act")
		local before = #said
		node.MouseEnter.fire()
		node.MouseButton1Down.fire()
		world.run(0.1)
		node.MouseButton1Up.fire()
		node.MouseLeave.fire()
		pressed += 1
		if feel and act ~= "none" and #said == before then
			complain(`The button {node.Name} {when} makes no sound`)
		end
	end
	for _, b in client.rects(667, 375) do
		if (b.class == "TextButton") and b.name:find("Window", 1, true) and math.min(b.w, b.h) < 34 then
			complain(`The button {b.name} is too small for a thumb`)
		end
		if style and style.cfg.frame == "bare" and b.clear < 0.9 and b.name:find("Window", 1, true) then
			local c = r.Color3.fromHex(b.color)
			if math.max(c.R, c.G, c.B) - math.min(c.R, c.G, c.B) > 0.3 then
				complain(`{b.name} is too colourful for a frightening game`)
			end
		end
	end
end
-- Buying answers both ways: too poor, then rich enough.
local function trade(w: any)
	local money = world.system("economy/currency")
	local function button(): any
		local take = w.frame:FindFirstChild("Take", true)
		return take or w.frame:FindFirstChild("Buy", true)
	end
	if not money or not button() then
		return
	end
	local function push(want: string)
		local from = #said
		button().Activated.fire()
		world.run(0.3)
		if feel and not table.find(said, want, from + 1) then
			complain(`The shop does not say "{want}"`)
		end
		world.run(1.5)
	end
	local function yes(): boolean
		return true
	end
	if money:Balance(p, "Coins") > 0 then
		money:Buy(p, "Coins", money:Balance(p, "Coins"), yes)
	end
	world.run(0.2)
	push("deny")
	if #world.system("economy/shop").cfg.offers == 0 then
		-- Only passes and products, and those need Roblox to be bought.
		settled("refusing")
		return
	end
	money:Grant(p, "Coins", 1e6, yes)
	world.run(0.2)
	local before = p:GetAttribute("Owned")
	push("buy")
	if p:GetAttribute("Owned") == before then
		complain("The first thing in the shop cannot be bought")
	end
	settled("buying")
end
local keys = 0
local names: { string } = {}
for name in client.bindings do
	table.insert(names, name)
end
table.sort(names)
for _, name in names do
	-- A key such as getting out takes the other keys of the vehicle with it.
	if not client.bindings[name] then
		continue
	end
	client.press(name)
	if client.bindings[name] then
		client.press(name, true)
	end
	keys += 1
	settled("key " .. name)
	if name == "RiseMenu" then
		measure(client, "with the menu open")
		hold(client.gui, "in the menu")
		client.press(name)
	end
end
-- Every window opens, fits both screens and gives way to the next one.
local dock = client.system("ui/dock")
for _, w in if dock then dock.windows else {} do
	if process.args[4] and process.args[3] == w.id then
		-- A preview shows the shop of somebody who has played a while.
		p:SetAttribute("Coins", tonumber(process.args[4]))
	end
	w:Open()
	world.run(0.5)
	settled("window " .. w.id)
	assert(w.frame and w.frame.Parent, "Window " .. w.id .. " does not open")
	measure(client, "with the window " .. w.id .. " open")
	if process.args[3] == w.id then
		local phone = process.args[2] == "phone"
		print("RISEBRICK_SCREEN " .. serde.encode("json", client.rects(if phone then 667 else 1280, if phone then 375 else 720, true)))
	end
	hold(w.frame, "in " .. w.id)
	if w.id == "Shop" and w.frame then
		trade(w)
	end
	settled("buttons in " .. w.id)
	w:Close()
end
if dock then
	hold(client.gui, "on the screen")
	settled("buttons")
end
-- Every scene is announced by the server, plays to its end and gives everything back.
local played = 0
local stage = client.system("fx/scenes")
for _, scene in if stage then stage.cfg.scenes else {} do
	-- One that began by itself ends first.
	for _ = 1, 60 do
		if p:GetAttribute("Watching") == nil then
			break
		end
		world.run(0.5)
	end
	local before = stage.Count
	local camera = world.workspace.CurrentCamera
	local kind, fov = camera.CameraType, camera.FieldOfView
	local kinds_ = world.system("npc/foes")
	local about: any = {}
	for _, k in if kinds_ then kinds_.cfg.kinds else {} do
		about = if k.boss then { model = k.model, scale = k.scale, name = k.name } else about
	end
	local spot = p.Character.PrimaryPart.Position
	-- Whoever sits at a wheel in the first person does not see themselves anyway.
	local hidden: { [any]: boolean } = {}
	for _, part in p.Character:GetDescendants() do
		if part:IsA("BasePart") and (part.LocalTransparencyModifier or 0) ~= 0 then
			hidden[part] = true
		end
	end
	-- The scene has to hide them itself, not whatever ran before it.
	for part in hidden do
		part.LocalTransparencyModifier = if part:GetAttribute("Covered") then 1 else 0
	end
	stage:Play(scene.name, { name = about.name or "Somebody", text = "7", odds = "1 in 100", model = about.model, scale = about.scale, at = spot + r.Vector3.new(0, -3, -20) })
	-- Sculpted figures need a moment to dress before the curtain rises.
	local lens = false
	for _, c in scene.cues do
		lens = lens or c.what == "eyes" or c.what == "see"
	end
	for _ = 1, 13 do
		-- A camera somebody else held before says nothing about the curtain.
		if not lens or kind ~= camera.CameraType and camera.CameraType == r.Enum.CameraType.Scriptable then
			break
		end
		world.run(0.1)
	end
	world.run(math.min(0.4, scene.seconds / 2))
	measure(client, "during the scene " .. scene.name)
	-- Through their own eyes nobody sees themselves standing in the room.
	local own = false
	for _, c in scene.cues do
		if c.at == 0 and (c.what == "eyes" or c.what == "see") then
			own = c.what == "eyes"
		end
	end
	for _, part in if own then p.Character:GetDescendants() else {} do
		if part:IsA("BasePart") and part.Transparency < 1 and (part.LocalTransparencyModifier or 0) < 1 then
			complain(`{scene.name}: players see themselves although it plays in their own eyes`)
			break
		end
	end
	for _ = 1, 6 do
		world.run(scene.seconds / 6)
		for _, cast in world.workspace.Scene:GetChildren() do
			-- A sculpted figure leaves its simple parts far away on purpose.
			local plain = cast.Name == "Cast" and cast.PrimaryPart and not cast:FindFirstChild("Figure")
			for _, part in if plain then cast:GetChildren() else {} do
				if part:IsA("BasePart") and part.Transparency < 1 and (part.Position - cast.PrimaryPart.Position).Magnitude > 200 then
					complain(`{scene.name}: {part.Name} of somebody in the scene stays behind`)
				end
			end
		end
	end
	world.run(2)
	for _, part in p.Character:GetDescendants() do
		if part:IsA("BasePart") and part:GetAttribute("Covered") and part.LocalTransparencyModifier ~= 1 then
			complain(`{part.Name} shows under its mesh after the scene {scene.name}`)
			break
		end
		if part:IsA("BasePart") and (part.LocalTransparencyModifier or 0) ~= 0 and not hidden[part] then
			complain(`The player stays invisible after the scene {scene.name}`)
			break
		end
	end
	settled("scene " .. scene.name)
	assert(stage.Count > before, "The scene " .. scene.name .. " never ends")
	assert(p:GetAttribute("Watching") == nil, "The scene " .. scene.name .. " still runs")
	assert(camera.CameraType == kind and math.abs(camera.FieldOfView - fov) < 0.01, "The scene " .. scene.name .. " keeps the camera")
	for _, node in client.gui:GetChildren() do
		if node:IsA("ScreenGui") and node:GetAttribute("BeforeScene") then
			complain(`{node.Name} is gone after the scene {scene.name}`)
		end
	end
	played += 1
end
-- Losing health and coming back must not break the interface.
local h = p.Character:FindFirstChildOfClass("Humanoid")
h.Health = 40
world.run(1)
settled("damage")
-- A smooth skin hides exactly the parts it replaces. Without it all of them show.
local skins, bare, figures, made = 0, 0, 0, 0
-- At a wheel in the first person somebody is hidden with all that they carry.
local torso = p.Character.PrimaryPart
local unseen = torso ~= nil and torso.LocalTransparencyModifier == 1
for _, model in world.workspace:GetDescendants() do
	if model:IsA("Model") and model:GetAttribute("Skin") and not (unseen and model:IsDescendantOf(p.Character)) then
		local covered = 0
		for _, part in model:GetChildren() do
			if part:IsA("BasePart") and part.LocalTransparencyModifier == 1 then
				covered += 1
			end
		end
		local mesh = model:FindFirstChild("Figure")
		if mesh and mesh:IsA("MeshPart") then
			-- Sculpted, or made by the joiner: some of its parts may stay on purpose.
			made += 1
			assert(covered >= 1, model:GetFullName() .. " has a mesh over parts that still show")
		elseif model:FindFirstChild("Skinned") then
			skins += 1
			assert(covered >= 2, model:GetFullName() .. " has a skin over parts that still show")
		else
			bare += 1
			assert(covered == 0, model:GetFullName() .. " hides parts without a skin")
		end
	end
	if model:IsA("BasePart") and model.Name:sub(-7) == "Skinned" then
		figures += 1
	end
	-- Walls, frames and doors the joiner made: hidden blocks have their mesh.
	if model:IsA("BasePart") and model:GetAttribute("Crafted") and model:GetAttribute("Covered") then
		local mesh = model.Parent and model.Parent:FindFirstChild("Figure")
		assert(mesh and mesh:IsA("MeshPart"), model:GetFullName() .. " is hidden and nothing stands there")
		made += 1
	end
end
-- Threads, ropes and hoses drawn by code: where two straight pieces meet at a bend
-- somebody sees their cut ends, unless a ball rounds the joint.
do
	local ends: { [string]: { any } }, rounds = {}, {}
	local function key(at: any, dx: number, dy: number, dz: number): string
		return `{at.X // 2 + dx},{at.Y // 2 + dy},{at.Z // 2 + dz}`
	end
	-- A game built around a ready world has no map of its own.
	local whole = world.workspace:FindFirstChild("Map")
	for _, part in world.workspace:GetDescendants() do
		if not part:IsA("Part") or part.Transparency >= 1 or part.Name:match("^P%d+$") or part.Name:match("^Set%d+_") or (whole and part:IsDescendantOf(whole)) then
			continue
		end
		local shape = tostring(part.Shape)
		if shape:match("Ball$") then
			local k = key(part.Position, 0, 0, 0)
			rounds[k] = rounds[k] or {}
			table.insert(rounds[k], part)
		elseif shape:match("Cylinder$") and part.Size.Y >= 0.3 and part.Size.X >= part.Size.Y then
			for _, side in { -1, 1 } do
				local tip = part.CFrame * r.Vector3.new(side * part.Size.X / 2, 0, 0)
				local k = key(tip, 0, 0, 0)
				ends[k] = ends[k] or {}
				table.insert(ends[k], { part = part, tip = tip, way = part.CFrame.RightVector * side })
			end
		end
	end
	local function near(at: any, list: any, see: (any) -> boolean): boolean
		for dx = -1, 1 do
			for dy = -1, 1 do
				for dz = -1, 1 do
					for _, one in list[key(at, dx, dy, dz)] or {} do
						if see(one) then
							return true
						end
					end
				end
			end
		end
		return false
	end
	local bends: { [string]: number } = {}
	for _, list in ends do
		for _, one in list do
			local thick = one.part.Size.Y
			local bent = near(one.tip, ends, function(two: any): boolean
				return two.part ~= one.part and two.part.Name == one.part.Name and math.abs(two.part.Size.Y - thick) < 0.02 and (two.tip - one.tip).Magnitude < thick * 1.1 and one.way:Dot(two.way) > -0.98 and one.way:Dot(two.way) < 0.3
			end)
			if bent and not near(one.tip, rounds, function(ball: any): boolean
				return ball.Size.Y > thick * 0.9 and (ball.Position - one.tip).Magnitude < thick * 0.6
			end) then
				bends[one.part.Name] = (bends[one.part.Name] or 0) + 0.5
			end
		end
	end
	for name, n in bends do
		assert(n < 6, `{name} is chained from straight pieces and shows its cut ends at {math.floor(n)} bends. Draw it with ctx.shared["world/models"].strand`)
	end
end
-- What moves in play takes its surface along, or shows its bare parts.
for _, thing in world.game:GetService("CollectionService"):GetTagged("Skin") do
	local name = thing.Name:match("^(.*)_Skin$")
	local place = thing.Parent
	local lead = name and place and place:FindFirstChild(name .. "_P0")
	if not lead or not lead:GetAttribute("Moves") or not lead:GetAttribute("Covered") then
		continue
	end
	-- Whoever steers it puts it back at once, so nothing else runs in between.
	local home, on = lead.CFrame, {}
	for _, f in client.system("world/skin").followers do
		for _, part in if f.thing == thing then f.parts else {} do
			on[part] = home:PointToObjectSpace(part.Position)
		end
	end
	lead.CFrame = home * r.CFrame.Angles(0.4, 0.3, 0) + r.Vector3.new(0, 3, 0)
	client.system("world/skin"):Trail()
	local along = 0
	for part, before in on do
		along += if (lead.CFrame:PointToObjectSpace(part.Position) - before).Magnitude < 0.05 then 1 else 0
	end
	assert(along > 0, `{thing:GetFullName()} moves, but its surface stays where it was`)
	lead.CFrame = home
	world.run(0.1)
end
-- Figures somebody sculpted for this game are seen, or their simple parts are.
local store = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local shelf = store and store:FindFirstChild("Figures")
-- Uploaded meshes and pictures show without any permission.
local uploaded = store ~= nil and store:FindFirstChild("Baked") ~= nil
local sculpted = 0
for _, model in world.workspace:GetDescendants() do
	if model:IsA("Model") and model:FindFirstChildOfClass("MeshPart") and model:FindFirstChild("Figure") then
		sculpted += 1
	end
end
-- Whoever stands or sits there with a head of their own looks at who comes near.
local people = client.system("world/figures")
local noticed, blind = 0, nil :: string?
local own = p.Character and p.Character.PrimaryPart
for _, rig in if people and own then people.rigs else {} do
	local head = false
	for _, bone in rig.figure.bones do
		head = head or bone.role == "head"
	end
	if noticed > 2 or not head or rig.driven or rig.figure.stiff or not people.rules.minds[rig.act] or not rig.model.Parent then
		continue
	end
	local back = own.CFrame
	-- To the front and to the side, only a turned head sees somebody there.
	own.CFrame = rig.root.CFrame * r.CFrame.new(-6, 0, -6)
	-- The camera of Roblox comes along with its player, whatever held it before.
	world.workspace.CurrentCamera.CFrame = own.CFrame * r.CFrame.new(0, 4, 12)
	for _ = 1, 12 do
		world.run(0.1)
	end
	if people.rules.minds[rig.act] and (own.Position - rig.root.Position).Magnitude < 10 then
		noticed += 1
		blind = blind or if math.abs(rig.yaw) < 15 then rig.name else nil
	end
	own.CFrame = back
end
assert(not blind, `{blind} looks past somebody who stands right in front`)
-- A game may shrink a thing before its mesh comes in. Grown again it has its own size.
local kit = client.system("world/models")
for _, rig in if people and kit and own then people.rigs else {} do
	if not kit.book[rig.name] or not people:Has(rig.name) then
		continue
	end
	local tiny = kit:Make(rig.name, {})
	tiny:ScaleTo(0.02)
	tiny:PivotTo(own.CFrame * r.CFrame.new(0, 0, -8))
	tiny.Parent = world.workspace
	for _ = 1, 20 do
		world.run(0.1)
	end
	tiny:ScaleTo(1)
	world.run(0.1)
	local large = 0
	for _, part in tiny:GetDescendants() do
		if part:IsA("MeshPart") then
			large = math.max(large, part.Size.X, part.Size.Y, part.Size.Z)
		end
	end
	tiny:Destroy()
	assert(large < people:Span(rig.name) * 1.5 + 1, `{rig.name} is {math.floor(large)} studs large after it was small`)
	break
end
if client.no_meshes and shelf then
	if uploaded then
		assert(sculpted > 0 and client.uploaded > 0, "Uploaded figures do not show")
	else
		assert(sculpted == 0, "Figures without permission")
	end
elseif shelf and world.system("npc/foes") then
	assert(sculpted > 0, "Figures were made and never shown")
end
if client.no_meshes and not uploaded then
	assert(figures == 0 and (bare > 0 or shelf ~= nil), "Models need their parts where meshes are not allowed")
elseif #client.meshes > 0 then
	assert(figures + made > 0 or sculpted > 0, "Meshes were made and never shown")
end
-- Under a smooth figure lie its simple parts. They stay hidden, also when somebody
-- walks into a building that was not shown before.
local where = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
local ground = world.workspace:FindFirstChild("Map")
for _, area in if ground then ground:GetChildren() else {} do
	local floor = area:FindFirstChild("Floor")
	if where and floor and area:FindFirstChild("Plan") then
		local before = where.CFrame
		where.CFrame = floor.CFrame + r.Vector3.new(0, 4, 0)
		world.run(1)
		for _, part in area:GetDescendants() do
			if part:IsA("BasePart") and part:GetAttribute("Covered") then
				assert(part.LocalTransparencyModifier == 1, "Simple parts show through the figure of " .. part:GetFullName())
			end
		end
		where.CFrame = before
		world.run(1)
	end
end
-- Studs lie on blocks of plastic only, and only where the pictures are allowed.
local studs, plastic = 0, 0
for _, node in world.workspace:GetDescendants() do
	if node:IsA("BasePart") and node.Material == r.Enum.Material.Plastic then
		plastic += 1
	elseif node.Name == "Studs" and node:IsA("Texture") then
		assert(node.Parent.Material == r.Enum.Material.Plastic, "Studs on " .. node.Parent:GetFullName())
		assert(node.ColorMapContent.Uri ~= nil, "Studs without a drawing")
		studs += 1
	end
end
if client.no_meshes and not uploaded then
	assert(studs == 0, "Studs without permission")
elseif plastic > 200 and world.game:GetService("ReplicatedStorage"):FindFirstChild("studs", true) then
	-- A game whose floors alone are drawn (src/build.ts) leaves its blocks plain.
	local drawn = client.system("world/studs").cfg.blocks
	assert(not drawn or studs > 0, "Blocks of plastic show no studs")
	assert(drawn or studs == 0, "Studs in a game that wants its blocks plain")
end
-- What stands at a plane turns away once its door is shut, and comes back.
local plane = world.system("vehicle/deck")
if plane and #plane.cfg.aside > 0 then
	-- Only who is on board shuts its door. The walk before may have shut it already.
	world.move(p, plane.cabin.Position + r.Vector3.new(0, 3, 0))
	plane.checked = 0
	world.run(12)
end
for _, row in if plane then plane.cfg.aside else {} do
	local place = ground:FindFirstChild(row.area)
	local before: { [any]: any } = {}
	for _, part in if place then place:GetDescendants() else {} do
		if part:IsA("BasePart") then
			before[part] = part.CFrame
		end
	end
	local function moved(): number
		local n = 0
		for part, frame in before do
			n += if (part.Position - frame.Position).Magnitude > 2 then 1 else 0
		end
		return n
	end
	plane.checked = 1
	world.run(row.seconds + 2)
	assert(moved() > 0, `{row.part} stays at the plane`)
	plane.checked = 0
	world.run(row.seconds + 2)
	assert(moved() == 0, `{row.part} does not come back to the plane`)
end
assert(#findings == 0, table.concat(findings, "\n"))
print(
	"RISEBRICK_CLIENT "
		.. serde.encode("json", {
			-- Text sizes, overlaps and screen edges held on every tested screen.
			readableHUD = 1,
			clientPlaces = places,
			clientKeys = keys,
			clientPrompts = used,
			clientAnswers = answered,
			clientTexts = texts,
			clientButtons = pressed,
			clientSounds = #client.sounds,
			clientParticles = client.particles,
			clientSkins = figures,
			clientScenes = played,
			clientFigures = sculpted,
			clientNoticed = noticed,
			clientStuds = studs,
		})
)
