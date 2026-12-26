--!strict
-- Exercise the exported server callbacks. Only this harness reads files.
-- The player jumps between markers. Physics, rendering and networking need Studio.
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local rb = require("@lune/roblox")

local function signal()
	local listeners = {}
	return {
		Connect = function(_, fn)
			table.insert(listeners, fn)
			return {
				Disconnect = function()
					local i = table.find(listeners, fn)
					if i then
						table.remove(listeners, i)
					end
				end,
			}
		end,
		Fire = function(_, ...)
			for _, fn in table.clone(listeners) do
				fn(...)
			end
		end,
	}
end

local function destroy(self)
	self.Parent = nil
	self.Destroying:Fire()
end

local function instance(class)
	return {
		ClassName = class,
		Destroying = signal(),
		Destroy = destroy,
		Enabled = true,
		Triggered = signal(),
		CFrame = rb.CFrame.new(),
		IsA = function(_, name)
			return name == class or name == "BasePart" and class == "Part"
		end,
	}
end

local function mapFrom(tree)
	local map = {}
	for id, room in tree do
		if id:sub(1, 1) == "$" then
			continue
		end
		local model, parts = {}, {}
		model.GetChildren = function()
			return table.clone(parts)
		end
		model.FindFirstChild = function(_, name)
			for _, part in parts do
				if part.Name == name then
					return part
				end
			end
			return nil
		end
		map[id] = model
		for name, child in room do
			if name:sub(1, 1) == "$" then
				continue
			end
			local p = child["$properties"]
			local part = instance(child["$className"])
			part.Name, part.Parent = name, model
			part.Anchored, part.CanCollide = p.Anchored, p.CanCollide ~= false
			part.CFrame = rb.CFrame.new(table.unpack(p.CFrame))
			part.Position = part.CFrame.Position
			part.Size = rb.Vector3.new(table.unpack(p.Size))
			model[name] = part
			table.insert(parts, part)
		end
	end
	return map
end

local function avatar(id, pose)
	local attrs = {}
	local root = {
		Position = pose.Position,
		CFrame = pose,
		IsA = function(_, name)
			return name == "BasePart"
		end,
	}
	local human = { Health = 100, MaxHealth = 100 }
	local player = {
		UserId = id,
		CharacterRemoving = signal(),
		GetAttribute = function(_, k)
			return attrs[k]
		end,
		SetAttribute = function(_, k, v)
			attrs[k] = v
		end,
		Character = {
			FindFirstChild = function(_, name)
				return if name == "HumanoidRootPart" then root else nil
			end,
			FindFirstChildOfClass = function(_, name)
				return if name == "Humanoid" then human else nil
			end,
			PivotTo = function(_, target)
				root.Position, root.CFrame = target.Position, target
			end,
			GetPivot = function()
				return root.CFrame
			end,
		},
	}
	root.Parent = player.Character
	return player
end

-- Route through intermediate room markers. Only doors that the actual
-- server has made passable may be traversed. No collision/pathfinding claim.
local function route(world, map, start, destination)
	local edges = {}
	for _, link in world.links do
		local blocked = false
		if link.lock then
			blocked = true
			for _, part in map[link.from]:GetChildren() do
				if part.Name:match("Door$") and not part.CanCollide then
					blocked = false
				end
			end
		end
		if not blocked then
			edges[link.from] = edges[link.from] or {}
			edges[link.to] = edges[link.to] or {}
			table.insert(edges[link.from], link.to)
			table.insert(edges[link.to], link.from)
		end
	end
	local queue, via = { start }, { [start] = start }
	local i = 1
	while not via[destination] do
		local room = assert(queue[i], "No open route to " .. destination)
		i += 1
		for _, nextRoom in edges[room] or {} do
			if not via[nextRoom] then
				via[nextRoom] = room
				table.insert(queue, nextRoom)
			end
		end
	end
	local path = { destination }
	while via[path[1]] ~= start do
		table.insert(path, 1, via[path[1]])
	end
	return path
end

local function run(harness, config, size)
	local map = mapFrom(harness.tree)
	local ctx = harness.context("server")
	ctx.story, ctx.world, ctx.multiplayer = config.story, config.world, config.multiplayer
	local systems, prompts, members = ctx.systems, {}, {}
	local players = {
		PlayerAdded = signal(),
		PlayerRemoving = signal(),
		GetPlayers = function()
			return table.clone(members)
		end,
	}
	local attributes = {}
	local timeouts = {}
	local clock = 100
	local services = {
		Players = players,
		TweenService = harness.tweens,
		ReplicatedStorage = {
			WaitForChild = function(_, name)
				assert(name == "Trendforge", "Missing replicated root")
				return {
					SetAttribute = function(_, key, value)
						attributes[key] = value
					end,
				}
			end,
		},
	}
	local function environment(trusted)
		local env = harness.environment("server")
		env.game = {
			GetService = function(_, name)
				return assert(services[name], "Unknown service " .. name)
			end,
		}
		env.workspace = {
			WaitForChild = function(_, name)
				assert(name == "Map", "Unknown workspace child")
				return map
			end,
			FindFirstChild = function(_, name)
				return if name == "Map"
					then {
						FindFirstChild = function(_, id)
							return map[id]
						end,
					}
					else nil
			end,
		}
		env.Instance = {
			new = function(class)
				local obj = instance(class)
				if class == "ProximityPrompt" then
					table.insert(prompts, obj)
				end
				return obj
			end,
		}
		if trusted then
			-- A coroutine advances the real trigger poll exactly one tick at a time.
			env.task = {
				wait = coroutine.yield,
				delay = function(seconds, fn)
					if trusted == "player/health" then
						table.insert(timeouts, { seconds = seconds, fn = fn })
					end
				end,
			}
			env.os = {
				clock = function()
					return clock
				end,
			}
			env.pcall = pcall
		end
		return env
	end
	local function load(side, id, env)
		local path = "src/" .. side .. "/Systems/" .. id .. ".luau"
		return harness.load(fs.readFile(harness.root .. "/" .. path), path, env)
	end
	local active = {}
	ctx.shared["core/signal"] = { new = signal }
	for _, id in
		{
			"core/party",
			"world/triggers",
			"world/doors",
			"world/hiding",
			"player/health",
			"story/objectives",
			"fx/jumpscare",
		}
	do
		if config.systems[id] then
			ctx.shared[id] = load("shared", id, harness.environment("shared"))
			systems[id] = load("server", id, environment(id))
			table.insert(active, id)
		end
	end
	local clients, cueRooms, animated = {}, {}, 0
	local client
	local current = config.world.spawn
	if systems["fx/jumpscare"] then
		client = require("./cue-client")
		local send = systems["core/net"].Send
		systems["core/net"].Send = function(net, target, topic, data)
			if topic == "scare" and data.cue then
				assert(table.find(members, target), "Missing cue recipient")
				if clients[target](data) then
					animated += 1
					cueRooms[current] = true
				end
			end
			send(net, target, topic, data)
		end
	end
	local scenes, known = {}, {}
	if systems["camera/sequence"] then
		for _, scene in config.systems["camera/sequence"].cutscenes do
			known[scene.name] = true
		end
		systems["camera/sequence"].PlayFor = function(_, target, name)
			assert(known[name], "Unknown cutscene " .. tostring(name))
			table.insert(scenes, { name = name, target = target })
			return true
		end
	end
	local custom = {}
	for _, m in harness.modules do
		local id = "custom/" .. m.name
		if m.side == "shared" then
			ctx.shared[id] = load("shared", id, harness.environment("shared"))
		elseif m.side == "server" then
			systems[id] = load("server", id, environment(false))
			table.insert(custom, id)
		end
	end
	local party = assert(systems["core/party"], "Story requires core/party")
	local zones = assert(systems["world/triggers"], "Story requires world/triggers")
	local goals = assert(systems["story/objectives"], "Story requires story/objectives")
	for _, id in active do
		systems[id]:Init(config.systems[id], ctx)
	end
	for _, id in custom do
		if systems[id].Init then
			systems[id]:Init({}, ctx)
		end
	end
	local spawnPose = map[config.world.spawn].Waypoint.CFrame
	local function join(id)
		local p = avatar(id, spawnPose)
		if client then
			-- Loading files may yield, so prepare clients outside the poll coroutine.
			clients[p] = client(harness, config, load, mapFrom(harness.tree), signal, instance)
		end
		table.insert(members, p)
		players.PlayerAdded:Fire(p)
		assert(p:GetAttribute("PartyState") == "alive", "Inactive party member")
		return p
	end
	local player = join(1)
	for _, id in custom do
		if systems[id].Start then
			systems[id]:Start()
		end
	end
	local poll = coroutine.create(function()
		zones:Start()
	end)
	local function tick()
		local ok, err = coroutine.resume(poll)
		assert(ok, tostring(err))
		assert(coroutine.status(poll) == "suspended" and err == zones.interval, "Unexpected zone poll suspension")
	end
	tick()
	local function move(p, part)
		local root = p.Character:FindFirstChild("HumanoidRootPart")
		root.Position, root.CFrame = part.Position, part.CFrame
		tick()
	end
	local function promptFor(part, step)
		assert(part and part.Parent, step.key .. ": missing interaction part")
		for _, prompt in prompts do
			if prompt.Parent == part and prompt.Enabled then
				return prompt
			end
		end
		error(step.key .. ": no enabled prompt in " .. step.room)
	end
	-- Run the real player and proximity handlers. No in-game purchases or wall-clock sleeps.
	local function recover(room, step)
		local p = player
		local helper = members[2]
		local health = assert(systems["player/health"], "Revive requires player/health")
		local root = p.Character:FindFirstChild("HumanoidRootPart")
		local human = p.Character:FindFirstChildOfClass("Humanoid")
		local hiding = systems["world/hiding"]
		if hiding and room.Latch then
			local latch = promptFor(room.Latch, step)
			move(p, room.Latch)
			latch.Triggered:Fire(p)
			assert(hiding:Hidden(p) and root.Anchored and root.CFrame == room.Inside.CFrame, "Locker entry failed")
			root.Position = root.CFrame.Position
			if helper then
				move(helper, room.Latch)
				latch.Triggered:Fire(helper)
				assert(not hiding:Hidden(helper), "Occupied locker accepted another player")
			end
		end
		health:Damage(p, human.Health)
		assert(not health:Alive(p) and root.Anchored and human.Health == 1, "Downed state failed")
		assert(not hiding or not hiding:Hidden(p), "Downed player left in locker")
		root.Position = root.CFrame.Position
		local rescue = promptFor(root, step)
		rescue.Triggered:Fire(p)
		assert(not health:Alive(p), "Self revival accepted")
		local timer = assert(timeouts[1], "Missing recovery timer")
		assert(timer.seconds == config.systems["player/health"].timeout, "Wrong recovery delay")
		if helper then
			local other = helper.Character:FindFirstChild("HumanoidRootPart")
			local distant = root.Position + rb.Vector3.new(100, 0, 0)
			other.Position, other.CFrame = distant, rb.CFrame.new(distant)
			rescue.Triggered:Fire(helper)
			assert(not health:Alive(p), "Remote revival accepted")
			move(helper, root)
			rescue.Triggered:Fire(helper)
			assert(health:Alive(p), "Nearby teammate could not revive")
		end
		local pose = root.CFrame
		timer.fn()
		assert(health:Alive(p) and not root.Anchored and rescue.Parent == nil, "Recovery did not clean up")
		assert(human.Health == human.MaxHealth * config.systems["player/health"].fraction, "Wrong recovery health")
		if helper then
			assert(root.CFrame == pose, "Stale timer teleported revived player")
		end
	end

	local sceneCount = 0
	for i, step in harness.expected do
		local tag = step.key .. " in " .. step.room
		assert(goals.state and goals.state.index == i, tag .. ": wrong initial objective")
		local room = map[step.room]
		local before = #scenes
		for _, id in route(config.world, map, current, step.room) do
			-- Deterministic timing for the replay, not an observed traversal time.
			clock += 4
			current = id
			move(player, map[id].Waypoint)
		end
		if step.trigger ~= "enter" then
			assert(goals.state.index == i, tag .. ": credited before interaction")
			local part = room.Card
			if step.trigger == "door" then
				part = nil
				for _, obj in room:GetChildren() do
					if obj.Name:match("Door$") then
						assert(not part, tag .. ": ambiguous door")
						part = obj
					end
				end
			end
			assert(part, tag .. ": missing marker")
			move(player, part)
			promptFor(part, step).Triggered:Fire(player)
			if step.trigger == "door" then
				assert(not part.CanCollide, tag .. ": door stayed locked")
			end
		end
		assert(goals.state.index == i + 1, tag .. ": objective did not advance exactly once")
		assert(party:Snapshot().progress[step.key] == 1, tag .. ": missing team credit")
		if step.scene then
			local played = scenes[before + 1]
			assert(played and played.name == step.scene and #scenes == before + 1, tag .. ": expected " .. step.scene)
			if config.multiplayer and config.multiplayer.cutscenes == "team" then
				assert(played.target == "all", step.scene .. ": team cutscene not sent to all")
			end
			sceneCount += 1
		end
		if i == 1 then
			for id = 2, size do
				join(id)
			end
			if config.multiplayer and config.multiplayer.death == "revive" then
				recover(room, step)
			end
			if size > 1 then
				local leader = table.remove(members, 1)
				leader.CharacterRemoving:Fire(leader.Character)
				players.PlayerRemoving:Fire(leader)
				player = members[#members]
			end
			-- A timeout may move a solo player to a checkpoint. A late joiner
			-- may still be at spawn or may have moved to provide first aid.
			local position = player.Character:GetPivot().Position
			local best = math.huge
			for name, model in map do
				local distance = (model.Waypoint.Position - position).Magnitude
				if distance < best then
					best = distance
					current = name
				end
			end
			assert(party:Snapshot().progress[step.key] == 1, tag .. ": progress lost on departure")
		end
	end
	for _, connection in config.world.links do
		if connection.lift then
			for _, pair in { { connection.from, connection.to }, { connection.to, connection.from } } do
				local button = map[pair[1]].LiftCall
				local prompt = promptFor(button, { key = "Lift", room = pair[1] })
				local root = player.Character:FindFirstChild("HumanoidRootPart")
				root.Position = spawnPose.Position + rb.Vector3.new(0, 1000, 0)
				local before = root.Position
				prompt.Triggered:Fire(player)
				assert(root.Position == before, "Lift accepted a distant player")
				root.Position = button.Position
				prompt.Triggered:Fire(player)
				assert(root.Position == map[pair[2]].Waypoint.Position, "Lift missed destination")
			end
		end
	end
	assert(attributes.Objective == "", "HUD objective was not cleared")
	local n = 0
	for _ in cueRooms do
		n += 1
	end
	return sceneCount, n, animated
end

return function(harness)
	local sizes, revivals = {}, {}
	local info = harness.config.multiplayer or { min = 1, max = 1 }
	local scenes, minimumRooms, deliveries = 0, math.huge, 0
	for _, size in { 1, 2, 4, info.max } do
		if size < info.min or size > info.max or table.find(sizes, size) then
			continue
		end
		local cfg = serde.decode("json", harness.raw)
		local count, rooms, effects = run(harness, cfg, size)
		scenes = count
		minimumRooms = math.min(minimumRooms, rooms)
		deliveries += effects
		table.insert(sizes, size)
		if size > 1 and info.death == "revive" then
			table.insert(revivals, size)
		end
	end
	return {
		storyPartySizes = sizes,
		storyRevivePartySizes = if #revivals > 0 then revivals else nil,
		storyStepsPerRun = #harness.expected,
		storyScenesPerRun = scenes,
		simulatedAnimatedRooms = if minimumRooms < math.huge then minimumRooms else nil,
		simulatedCueDeliveries = deliveries,
	}
end
