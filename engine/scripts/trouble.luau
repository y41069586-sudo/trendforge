--!strict
--[[
	What happens to a game when players do what no plan foresees (Lune):

	  lune run scripts/trouble.luau <game.rbxlx> <result.json> <case>

	Every case begins with a fresh server. It tells what happened, not whether that
	is good: src/trouble.ts reads it. The world is the rebuilt server and not Roblox,
	so nobody falls or is hit by physics here, falling out is put there by hand.
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local r = emulator.roblox
local V = r.Vector3
local which = process.args[3]

math.randomseed(7)
local world = emulator.open(process.args[1], true)
world.internal.env.print = function() end
world.begin(nil)
-- What the game lets its players say: a cheat reads all of it out of the client.
local topics: { { name: string, schema: any } } = {}
do
	local bus = world.system("core/net")
	if bus and bus.Bind then
		local bind = bus.Bind
		function bus.Bind(self: any, name: string, schema: any, ...)
			table.insert(topics, { name = name, schema = schema })
			return bind(self, name, schema, ...)
		end
	end
end
world.boot()
local players = world.players
local root = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local spawn = world.workspace:FindFirstChildWhichIsA("SpawnLocation", true)
local start = if spawn then spawn.Position + V.new(0, 3, 0) else V.new(0, 5, 0)

local out: any = { case = which, notes = {}, silent = {}, used = 0 }
local client: any = nil
local function join(back: number?): any
	local p = world.join(r.CFrame.new(start), back)
	if not client then
		client = require("./client").attach(world, p, true)
		world.run(0.5)
		client.click("PLAY")
		client.settle()
	end
	return p
end
local function words(): { [string]: boolean }
	local seen = {}
	if client then
		for _, rect in client.rects(1280, 720, true) do
			if rect.text and rect.text ~= "" then
				-- A clock that goes on is no news.
				seen[(tostring(rect.text):sub(1, 90):gsub("%d+", "#"))] = true
			end
		end
	end
	return seen
end
local function fresh(before: { [string]: boolean }): { string }
	local list = {}
	for text in words() do
		if not before[text] and #list < 8 then
			table.insert(list, text)
		end
	end
	table.sort(list)
	return list
end
local function alive(p: any): boolean
	local h = p.Character and p.Character.Parent and p.Character:FindFirstChildOfClass("Humanoid")
	return h ~= nil and h ~= false and h.Health > 0
end
local function at(p: any): { number }?
	local body = p.Character and p.Character.PrimaryPart
	if not body then
		return nil
	end
	return { math.round(body.Position.X), math.round(body.Position.Y), math.round(body.Position.Z) }
end
local function attributes(p: any): { [string]: any }
	return p:GetAttributes()
end
-- What was known about a player and is not known any more.
local function forgotten(p: any, before: { [string]: any }): { string }
	local list, now = {}, attributes(p)
	for key, value in before do
		if now[key] == nil then
			table.insert(list, `{key} was {tostring(value):sub(1, 40)}`)
		end
	end
	table.sort(list)
	return list
end
-- What holds somebody: a camera somebody else has, feet that stand still. A scene
-- may do that. When it was cut off, everything of it has to be given back.
local function held(p: any): { string }
	local list = {}
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	local body = p.Character and p.Character.PrimaryPart
	if client and world.local_player == p and world.workspace.CurrentCamera.CameraType == r.Enum.CameraType.Scriptable then
		table.insert(list, "the camera is not theirs")
	end
	if h and h.WalkSpeed <= 0 and not h.SeatPart then
		table.insert(list, "they cannot walk")
	end
	if body and body.Anchored then
		table.insert(list, "their body is fixed")
	end
	return list
end
local wait_ = (players.RespawnTime or 5) + 1
-- After a death: how long until there is a body again, and what the screen says meanwhile.
local function after(p: any, before: { [string]: boolean }): any
	local told, heard = nil, #client.sounds
	local free = #held(p) == 0
	for second = 1, 60 do
		world.run(1)
		if second == 2 then
			told = fresh(before)
		end
		if alive(p) then
			world.run(2)
			local place, sounds = at(p), #client.sounds - heard
			-- A short scene after coming back is fine, one without an end is not.
			local stuck = {}
			if free then
				for _ = 1, 25 do
					stuck = if alive(p) then held(p) else {}
					if #stuck == 0 then
						break
					end
					world.run(1)
				end
			end
			return { back = second, at = place, told = told, sounds = sounds, stuck = stuck }
		end
	end
	return { told = told, later = fresh(before), sounds = #client.sounds - heard }
end
local function prompts(): { any }
	local list, kinds = {}, {}
	for _, node in world.workspace:GetDescendants() do
		if node:IsA("ProximityPrompt") and node.Enabled and node.Parent and node.Parent:IsA("BasePart") then
			-- Forty equal shelves are one kind of thing.
			local kind = `{node.ActionText}|{node.ObjectText}|{(node.Parent.Name:gsub("%d+", ""))}`
			if not kinds[kind] and #list < 24 then
				kinds[kind] = true
				table.insert(list, node)
			end
		end
	end
	return list
end
local function called(node: any): string
	local names = {}
	while node and node ~= world.workspace do
		table.insert(names, 1, node.Name)
		node = node.Parent
	end
	return table.concat(names, "/")
end
-- Everything a player could notice, as one long list of facts.
local function picture(p: any): { [any]: any }
	local s: { [any]: any } = {}
	local function note(node: any)
		for key, value in node:GetAttributes() do
			s[`{tostring(node)}@{key}`] = value
		end
	end
	note(root)
	note(p)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if h then
		s.speed, s.health = h.WalkSpeed, h.Health
	end
	local parts = 0
	for _, node in world.workspace:GetDescendants() do
		if node:IsA("BasePart") and not node:IsA("Terrain") and not node:IsDescendantOf(p.Character) then
			parts += 1
			s[node] = `{node.CFrame}{node.Transparency}{node.Color}{node.Material}`
		elseif node:IsA("Light") or node:IsA("ParticleEmitter") or node:IsA("Highlight") then
			s[node] = tostring(node.Enabled)
		elseif node:IsA("ProximityPrompt") then
			s[node] = `{node.Enabled}{node.ActionText}{node.ObjectText}`
		end
	end
	s.parts = parts
	return s
end
local function changes(a: { [any]: any }, b: { [any]: any }): { [any]: boolean }
	local list = {}
	for key, value in b do
		if a[key] ~= value then
			list[key] = true
		end
	end
	for key in a do
		if b[key] == nil then
			list[key] = true
		end
	end
	return list
end

local cases: { [string]: () -> () } = {}
function cases.dies()
	local ann = join()
	world.run(15)
	local known, seen = attributes(ann), words()
	ann.Character:FindFirstChildOfClass("Humanoid").Health = 0
	out.Ann = after(ann, seen)
	out.lost = forgotten(ann, known)
	-- A second time, right after coming back, is where state of the first life shows.
	if alive(ann) then
		seen = words()
		ann.Character:FindFirstChildOfClass("Humanoid").Health = 0
		out.again = after(ann, seen)
	end
end
function cases.falls()
	local ann = join()
	world.run(15)
	local seen = words()
	world.fall(ann)
	out.Ann = after(ann, seen)
end
function cases.together()
	local ann, bob = join(), join()
	world.run(15)
	local seen = words()
	for _, p in { ann, bob } do
		p.Character:FindFirstChildOfClass("Humanoid").Health = 0
	end
	out.Ann = after(ann, seen)
	out.Bob = after(bob, seen)
end
function cases.late()
	local ann = join()
	world.run(75)
	local bob = join()
	world.run(5)
	out.body = alive(bob)
	out.at = at(bob)
	-- What the first one knows about their goal and the newcomer does not.
	local missing = {}
	for _, key in { "Objective", "Focus", "GoalAt" } do
		if ann:GetAttribute(key) ~= nil and ann:GetAttribute(key) ~= "" and bob:GetAttribute(key) == nil then
			table.insert(missing, key)
		end
	end
	out.missing = missing
	world.run(30)
	out.stands = alive(bob)
end
function cases.leaves()
	local ann, bob = join(), join()
	world.run(10)
	-- One goes in the middle of holding something, the other plays on.
	local prompt = prompts()[1]
	if prompt then
		world.move(bob, prompt.Parent.Position + V.new(2, 1, 0))
		world.run(0.2)
		prompt.PromptButtonHoldBegan.fire(bob)
		out.held = called(prompt.Parent)
	end
	local common = attributes(bob)
	world.leave(bob)
	world.run(20)
	out.staysAlive = alive(ann)
	-- Then nobody is there for a while, and the same person comes back.
	local id, known = ann.UserId, attributes(ann)
	for key in known do
		-- What only the screen of the first one wrote is not kept by a server.
		if common[key] == nil then
			known[key] = nil
		end
	end
	world.leave(ann)
	world.run(30)
	local back = world.join(r.CFrame.new(start), id)
	world.run(10)
	out.body = alive(back)
	out.lost = forgotten(back, known)
end
function cases.uses()
	local ann = join()
	world.run(12)
	for _, prompt in prompts() do
		local part = prompt.Parent
		if #world.errors > 0 or not part or not part.Parent or not prompt.Enabled then
			continue
		end
		if not alive(ann) then
			world.run(wait_)
			if not alive(ann) then
				break
			end
		end
		local stand = part.Position + V.new(2, 1, 0)
		world.move(ann, stand)
		world.run(1)
		-- Whatever moves by itself moves without a hand too, so it is measured first.
		local a = picture(ann)
		world.run(1.2)
		local b, seen, heard = picture(ann), words(), #client.sounds
		local idle = changes(a, b)
		-- Letting go too early may do nothing, but it may not break anything.
		if prompt.HoldDuration > 0 then
			prompt.PromptButtonHoldBegan.fire(ann)
			world.run(prompt.HoldDuration * 0.4)
			prompt.PromptButtonHoldEnded.fire(ann)
			world.run(0.2)
			b, seen, heard = picture(ann), words(), #client.sounds
		end
		if (ann.Character.PrimaryPart.Position - part.Position).Magnitude > prompt.MaxActivationDistance then
			world.move(ann, stand)
		end
		local text = `{called(part)} ("{prompt.ActionText}")`
		if world.use(ann, part) then
			world.run(1.2)
			out.used += 1
			local shown, more = false, #fresh(seen) > 0
			for key in changes(b, picture(ann)) do
				shown = shown or not idle[key]
			end
			local sound = #client.sounds > heard
			if not shown and not more and not sound then
				table.insert(out.silent, text)
			elseif not sound then
				out.mute = out.mute or {}
				table.insert(out.mute, text)
			end
		end
	end
end
-- The first thing that holds somebody and lets go again by itself is a scene. What
-- holds all the time is how the game is played, like the view out of a car.
function cases.scene()
	local ann = join()
	local since: number? = nil
	for _ = 1, 240 do
		world.run(0.5)
		local holds = held(ann)
		if #holds > 0 then
			since = since or world.now
			out.held = table.concat(holds, ", ")
		elseif since and world.now - since >= 1 then
			out.scene = { since, world.now }
			return
		else
			since = nil
		end
	end
end
-- Dies in the middle of it. The same server again, so it comes at the same time.
function cases.cut()
	local from, to = tonumber(process.args[4]) or 0, tonumber(process.args[5]) or 0
	local ann = join()
	world.run(math.max(0, (from + to) / 2 - world.now))
	if #held(ann) == 0 or not alive(ann) then
		return
	end
	out.held = table.concat(held(ann), ", ")
	local seen = words()
	ann.Character:FindFirstChildOfClass("Humanoid").Health = 0
	out.Ann = after(ann, seen)
	-- As long as the whole scene would take, and half a minute more.
	local stuck = {}
	for _ = 1, 30 + math.ceil(to - from) do
		stuck = held(ann)
		if #stuck == 0 then
			break
		end
		world.run(1)
	end
	out.Ann.stuck = stuck
end
function cases.alone()
	local ann = join()
	world.run(60)
	out.body = alive(ann)
	local a = picture(ann)
	world.run(30)
	local n = 0
	for _ in changes(a, picture(ann)) do
		n += 1
	end
	out.moves = n
	local waiting = {}
	for text in words() do
		local low = text:lower()
		if (low:find("waiting") or low:find("need") or low:find("more")) and low:find("player") then
			table.insert(waiting, text)
		end
	end
	out.waiting = waiting
end
function cases.full()
	local most = 8
	local config = root and root:FindFirstChild("Config")
	local party = config and world.require(config).multiplayer
	if party and party.max then
		most = math.clamp(party.max, 2, 16)
	end
	local all = {}
	for _ = 1, most do
		table.insert(all, join())
	end
	world.run(30)
	out.players = most
	local without, missing = 0, {}
	for i, p in all do
		if not alive(p) then
			without += 1
		end
		for _, key in { "Objective", "Focus", "GoalAt" } do
			local first = all[1]:GetAttribute(key)
			if i > 1 and first ~= nil and first ~= "" and p:GetAttribute(key) == nil and not table.find(missing, key) then
				table.insert(missing, key)
			end
		end
	end
	out.without, out.missing = without, missing
	-- Everybody goes at once, as when a server ends.
	for i = #all, 1, -1 do
		world.leave(all[i])
	end
	world.run(3)
end
-- Somebody whose client is not the one of the game. They say whatever they like,
-- as often as they like, and only the server decides what comes of it.
function cases.cheats()
	local ann, bob = join(), join()
	world.run(12)
	local function numbers(p: any): { [string]: number }
		local list = {}
		for key, value in p:GetAttributes() do
			if type(value) == "number" then
				list[key] = value
			end
		end
		local stats = p:FindFirstChild("leaderstats")
		for _, value in if stats then stats:GetChildren() else {} do
			if type(value.Value) == "number" then
				list["leaderstats/" .. value.Name] = value.Value
			end
		end
		return list
	end
	local function state(p: any): any
		local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
		return { numbers = numbers(p), health = h and h.Health or 0, body = alive(p) }
	end
	-- What goes up without anybody saying anything is no gain by saying something.
	local quiet = numbers(bob)
	world.run(6)
	local drift = {}
	for key, value in numbers(bob) do
		drift[key] = math.abs(value - (quiet[key] or 0))
	end
	out.gains, out.harms, out.said = {}, {}, 0
	local some: any = nil
	local function short(value: any): string
		if type(value) == "table" then
			local list = {}
			for k, v in value do
				table.insert(list, `{k}={short(v)}`)
			end
			table.sort(list)
			return "{" .. table.concat(list, ", "):sub(1, 90) .. "}"
		end
		return tostring(value):sub(1, 40)
	end
	local function try(name: string, what: string, act: () -> ())
		if #world.errors > 5 or #out.gains > 5 then
			return
		end
		if not alive(bob) then
			world.run(wait_)
		end
		local errors, mine, other = #world.errors, state(bob), state(ann)
		local ok, err = pcall(act)
		if not ok then
			table.insert(world.errors, tostring(err))
		end
		world.run(0.6)
		out.said += 1
		if #world.errors > errors then
			table.insert(out.harms, { how = "error", who = name, said = what, came = tostring(world.errors[errors + 1]):sub(1, 400) })
			-- One bad message shows it, the rest would only repeat it.
			while #world.errors > errors do
				table.remove(world.errors)
			end
		end
		for key, value in numbers(bob) do
			local before = mine.numbers[key] or 0
			if value ~= value or math.abs(value) == math.huge then
				table.insert(out.gains, { who = name, said = what, what = key, from = before, to = tostring(value) })
			elseif value - before > math.max(1000, math.abs(before) * 10, (drift[key] or 0) * 10) then
				table.insert(out.gains, { who = name, said = what, what = key, from = before, to = value })
			end
		end
		local now = state(ann)
		if other.body and (not now.body or now.health < other.health - 30) then
			table.insert(out.harms, { how = "hurt", who = name, said = what })
		end
		if some and not some.Parent then
			table.insert(out.harms, { how = "gone", who = name, said = what, came = some.Name })
			some = nil
		end
	end
	local function tame(rule: any): any
		return if rule.kind == "boolean" then true elseif rule.kind == "string" then "a" else math.max(rule.min or 0, math.min(rule.max or 1, 1))
	end
	for i, topic in topics do
		if i > 40 then
			break
		end
		local plain = {}
		for key, rule in topic.schema do
			plain[key] = tame(rule)
		end
		local tries = { plain }
		-- Only what the rules let through reaches the game, so its edges are tried.
		for key, rule in topic.schema do
			for _, value in
				if rule.kind == "string"
					then { "", string.rep("A", rule.max or 128), "../Admin", "\0" } :: { any }
					elseif rule.kind == "boolean" then { false }
					else { rule.min or -1e9, rule.max or 1e9, 0 }
			do
				local one = table.clone(plain)
				one[key] = value
				if #tries < 10 then
					table.insert(tries, one)
				end
			end
		end
		for _, one in tries do
			try(topic.name, short(one), function()
				world.tell(bob, topic.name, one)
			end)
		end
	end
	-- A piece of the world that is handed over as if it belonged to them.
	for _, node in world.workspace:GetDescendants() do
		if node:IsA("BasePart") and not node:IsA("SpawnLocation") and not node.Parent:FindFirstChildOfClass("Humanoid") then
			some = node
			break
		end
	end
	local deep: any = {}
	for _ = 1, 30 do
		deep = { deep }
	end
	local wild: { { any } } = {
		{},
		{ 0 / 0 },
		{ math.huge },
		{ -1e9 },
		{ 1e9 },
		{ string.rep("A", 5000) },
		{ true },
		{ {} },
		{ deep },
		{ ann },
		{ ann, 1e9 },
		{ ann.Character },
		{ some },
		{ V.new(0 / 0, 0, 0) },
		{ V.new(1e9, 1e9, 1e9) },
	}
	local usual: { [any]: { any } } = {}
	for _, one in world.heard do
		usual[one.remote] = one.args
	end
	local n = 0
	for _, remote in world.game:GetDescendants() do
		local calls = remote:IsA("RemoteFunction")
		if remote.Name == "RisebrickBus" or not (calls or remote:IsA("RemoteEvent") or remote:IsA("UnreliableRemoteEvent")) then
			continue
		end
		local answer = calls and remote.OnServerInvoke
		if (calls and not answer) or (not calls and remote.OnServerEvent.count() == 0) then
			continue
		end
		n += 1
		if n > 20 then
			break
		end
		local function say(args: { any })
			if calls then
				(answer :: any)(bob, table.unpack(args))
			else
				remote.OnServerEvent.fire(bob, table.unpack(args))
			end
		end
		local name = called(remote):gsub("^.*Trendforge/", "")
		local list = table.clone(wild)
		-- What the real client says, with every number in it bent.
		local own = usual[remote]
		for i, value in own or {} do
			for _, bent in if type(value) == "number" then { 0 / 0, 1e9, -1e9 } else { false :: any } do
				local one = table.clone(own :: any)
				one[i] = bent
				table.insert(list, one)
			end
		end
		for _, args in list do
			try(name, short(args), function()
				say(args)
			end)
		end
		if own then
			try(name, `{short(own)}, 100 times within a second`, function()
				for _ = 1, 100 do
					say(own)
					world.run(0.01)
				end
			end)
		end
	end
	out.remotes, out.topics = n, #topics
	out.stands = alive(ann)
end
-- A server lives for hours. What is made and never taken away adds up there.
function cases.long()
	local ann = join()
	local bob = join()
	local function weight(): any
		local parts, links = 0, 0
		for _, node in world.game:GetDescendants() do
			parts += 1
		end
		for node, d in world.internal.data do
			if type(d) == "table" and d.signals and not d.gone then
				for _, s in d.signals do
					links += s.count()
				end
			end
		end
		return { things = parts, links = links }
	end
	out.weights = {}
	local list = prompts()
	world.run(20)
	for round = 1, 5 do
		-- Play a little, so that whatever is made in play is made.
		for i = 1, 6 do
			local prompt = list[(round * 6 + i) % math.max(1, #list) + 1]
			if prompt and prompt.Parent and alive(ann) then
				world.move(ann, prompt.Parent.Position + V.new(2, 1, 0))
				world.run(0.3)
				world.use(ann, prompt.Parent)
			end
			world.run(1)
		end
		if alive(bob) then
			bob.Character:FindFirstChildOfClass("Humanoid").Health = 0
		end
		world.skip(150)
		local before = #world.sent
		world.run(5)
		local w = weight()
		w.sent = 0
		for i = before + 1, #world.sent do
			local to = world.sent[i].player
			w.sent += if to == nil or to == ann then 0.2 else 0
		end
		w.minute = math.round(world.now / 60)
		table.insert(out.weights, w)
	end
	out.body = alive(ann)
end
local ok, err = pcall(cases[which])
if not ok then
	table.insert(out.notes, tostring(err):sub(1, 600))
end
out.errors, out.warnings = {}, {}
for i, text in world.errors do
	if i <= 6 then
		table.insert(out.errors, tostring(text):sub(1, 700))
	end
end
for i, text in world.warnings do
	if i <= 6 then
		table.insert(out.warnings, tostring(text):sub(1, 300))
	end
end
fs.writeFile(process.args[2], serde.encode("json", out))
