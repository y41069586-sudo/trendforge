--!strict
-- Plays the building blocks that carry a whole game: rooms that are new each time,
-- plots one furnishes and shows of short games. People come late, leave in the
-- middle, die, ask for what is not theirs and begin again. Works with the
-- settings of any game, so it also runs for the games of customers.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
-- As a published game: what one owns is kept for the next visit.
local world = emulator.open(process.args[1], true)
local r = emulator.roblox
local evidence: { [string]: any } = {}
world.boot()
local shared = world.game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge")
local config = world.require(shared:FindFirstChild("Config"))
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local p, q = world.join(spawn), world.join(spawn)
local client = clients.attach(world, p)
world.enter({ p, q })
client.settle()
world.run(0.5)
local bus = shared:FindFirstChild("RisebrickBus")
-- The first player has a real client, and that counts its requests itself.
local serial: { [any]: number } = {}
local function ask(who: any, topic: string, data: any): boolean
	world.run(0.35)
	if who == p then
		local answer = false
		client.system("core/net"):Ask(topic, data, function(ok)
			answer = ok
		end)
		world.run(0.1)
		return answer
	end
	serial[who] = (serial[who] or 0) + 1
	local before = #world.sent
	bus.OnServerEvent.fire(who, serial[who], topic, data)
	world.run(0.1)
	for i = before + 1, #world.sent do
		local m = world.sent[i]
		if m.player == who and m.args[1] == serial[who] then
			return m.args[2] == true
		end
	end
	return false
end
local function coins(who: any): number
	return who:GetAttribute("Coins") or 0
end
local function root(who: any): any
	return who.Character.PrimaryPart
end
-- Until something holds, or too long.
local function wait(what: string, seconds: number, fn: () -> any)
	local from = world.now
	while not fn() do
		assert(world.now - from < seconds, what)
		world.run(0.2)
	end
end
local money = config.systems["economy/currency"] and world.system("economy/currency")

local function plots(cfg: any)
	local S = world.system("world/placing")
	local rules, kinds = S.rules, {}
	for _, kind in cfg.kinds do
		kinds[kind.key] = kind
	end
	assert(#cfg.spots > 0, "world/placing has no plots (spots)")
	assert(#cfg.kinds > 0, "world/placing has nothing to place (kinds)")
	local folder = world.workspace:FindFirstChild("Plots")
	local function things(who: any): any
		return folder:FindFirstChild("Things" .. who:GetAttribute("Plot"))
	end
	assert(p:GetAttribute("Plot"), "The first player gets no plot")
	local kind
	for _, one in cfg.kinds do
		if not kind and not one.flat and one.most >= 2 then
			kind = one
		end
	end
	kind = kind or cfg.kinds[1]
	local function standing(): number
		return #things(p):GetChildren()
	end
	local before = standing()
	if (S:Home(p).has[kind.key] or 0) < 1 then
		assert(S:Give(p, kind.key, 1), "Giving a thing is refused: " .. kind.key)
	end
	-- Not theirs, not there, not on it.
	assert(not ask(p, "place", { kind = "NothingLikeThis", x = 0, z = 0, turn = 0 }), "An unknown thing can be placed")
	assert(not ask(p, "place", { kind = kind.key, x = cfg.wide, z = 0, turn = 0 }), "A thing can stand outside of the plot")
	assert(not ask(p, "place", { kind = kind.key, x = 0.5, z = 0, turn = 0 }), "A thing can stand between two cells")
	assert(ask(p, "place", { kind = kind.key, x = 0, z = 0, turn = 0 }), "Placing is refused: " .. kind.key)
	assert(standing() == before + 1, "What was placed is not in the world")
	local id
	for key, item in S:Home(p).things do
		if item.kind == kind.key and item.x == 0 and item.z == 0 then
			id = key
		end
	end
	local model = things(p):FindFirstChild(id)
	local floor = S:PlotOf(p)
	local at = floor.CFrame:PointToObjectSpace(model:GetPivot().Position)
	assert(math.abs(at.X) <= floor.Size.X / 2 and math.abs(at.Z) <= floor.Size.Z / 2, "The thing does not stand on the plot")
	if S:Give(p, kind.key, 1) then
		assert(not ask(p, "place", { kind = kind.key, x = 0, z = 0, turn = 0 }), "Two things stand in the same place")
	end
	if q:GetAttribute("Plot") then
		assert(not ask(q, "placetake", { id = id }) or not S:Home(q).things[id], "Somebody else can take it away")
		assert(S:Home(p).things[id], "Somebody else took it away")
	end
	local w = rules.size(kind, 0)
	local free = math.min(w, cfg.wide - w)
	assert(ask(p, "placemove", { id = id, x = free, z = 0, turn = 0 }), "Moving is refused")
	assert(math.abs(floor.CFrame:PointToObjectSpace(model:GetPivot().Position).X - at.X) > 0.1 or free == 0, "What was moved stands where it was")
	local owned = S:Home(p).has[kind.key] or 0
	assert(ask(p, "placetake", { id = id }), "Taking back is refused")
	assert((S:Home(p).has[kind.key] or 0) == owned + 1 and standing() == before, "What was taken back is lost or still stands")
	assert(not ask(p, "placetake", { id = id }), "Taking back works twice")
	-- A price is paid once and exactly, and nobody buys without it.
	for _, one in cfg.kinds do
		if money and one.price > 0 and (S:Home(q).has[one.key] or 0) + rules.count(S:Home(q), one.key) < one.most then
			if coins(q) < one.price then
				assert(not ask(q, "placebuy", { kind = one.key }), "Bought without coins: " .. one.key)
				money:Grant(q, "Coins", one.price, function()
					return true
				end)
			end
			local had, has = coins(q), S:Home(q).has[one.key] or 0
			assert(ask(q, "placebuy", { kind = one.key }), "Buying is refused: " .. one.key)
			assert(had - coins(q) == one.price and S:Home(q).has[one.key] == has + 1, "A wrong price or nothing for it: " .. one.key)
			evidence.bought = one.key
			break
		end
	end
	-- The hand of the real client: take it out, a place, put it down.
	local hand = client.system("world/placing")
	assert(hand:Hold(kind.key), "The client cannot take it into the hand")
	world.run(0.3)
	assert(hand:Carrying() and hand:Carrying().ok, "The preview fits nowhere on the plot")
	assert(client.click("Turn"), "There is no button to turn")
	local there = hand:Carrying()
	local x, z = there.x, there.z
	assert(client.click("Put here"), "There is no button to put it down")
	world.run(0.4)
	local found = false
	for _, item in S:Home(p).things do
		found = found or (item.x == x and item.z == z and item.turn == 1 and item.kind == kind.key)
	end
	assert(found, "What the client put down does not stand there")
	hand:Stop()
	-- Gone and back: everything stands again.
	local kept = standing()
	local number = q:GetAttribute("Plot")
	local second = q
	if number then
		assert(S:Give(q, kind.key, 1) or (S:Home(q).has[kind.key] or 0) > 0, "Giving is refused the second time")
		assert(ask(q, "place", { kind = kind.key, x = 0, z = 0, turn = 1 }), "The second player cannot place")
		local was = #things(q):GetChildren()
		-- All plots taken: the next one waits and gets the first that is free.
		local crowd = {}
		while #crowd < #cfg.spots - 1 do
			table.insert(crowd, world.join(spawn))
		end
		local last = crowd[#crowd]
		assert(last:GetAttribute("Plot") == nil, "There are more players with plots than plots")
		world.leave(q)
		world.run(0.5)
		assert(last:GetAttribute("Plot") == number, "A free plot goes to nobody")
		assert(#things(last):GetChildren() <= 0 + (if next(S:Home(last).things) then 99 else 0), "Things of somebody who left still stand")
		for _, one in crowd do
			world.leave(one)
		end
		second = world.join(spawn, q.UserId)
		world.run(1)
		assert(second:GetAttribute("Plot"), "Whoever comes back gets no plot")
		assert(#things(second):GetChildren() == was, "After coming back not everything stands again")
		evidence.cameBack = was
	end
	assert(standing() == kept, "The plot of somebody else changed meanwhile")
	evidence.plots, evidence.kinds = #cfg.spots, #cfg.kinds
	q = second
end

local function rooms(cfg: any)
	local S = world.system("world/rooms")
	local plan = S:Plan()
	local folder = world.workspace:FindFirstChild("Rooms")
	assert(plan and folder and #folder:GetChildren() == #plan.rooms, "Rooms are missing")
	local corner = r.Vector3.new(cfg.at[1], cfg.at[2], cfg.at[3])
	local solid = {}
	for _, part in folder:GetDescendants() do
		if part:IsA("BasePart") and part.CanCollide and part.Transparency < 1 then
			table.insert(solid, part)
		end
	end
	local function blocked(at: any, size: number): any
		for _, part in solid do
			local d = part.CFrame:PointToObjectSpace(at)
			if math.abs(d.X) < part.Size.X / 2 + size and math.abs(d.Y) < part.Size.Y / 2 + 1.5 and math.abs(d.Z) < part.Size.Z / 2 + size then
				return part
			end
		end
		return nil
	end
	-- A body fits through every opening, from two studs before it to two behind.
	for _, door in plan.doors do
		local d = S.rules.ways[door.way]
		local edge = corner + r.Vector3.new((door.x + 0.5 + d[1] / 2) * cfg.cell, 3, (door.z + 0.5 + d[2] / 2) * cfg.cell)
		for step = -2, 2 do
			local part = blocked(edge + r.Vector3.new(d[1], 0, d[2]) * step, 1)
			assert(not part, `The opening between room {door.a} and {door.b} is closed by {part and part.Name}`)
		end
		-- Beside it is a wall, nobody looks out of the map.
		local aside = edge + r.Vector3.new(d[2], 0, d[1]) * (cfg.door / 2 + 1)
		assert(blocked(aside, 0.2), `There is a hole beside the opening of room {door.a}`)
	end
	local reached, times = {}, 0
	S.Reached:Connect(function(who)
		reached[who] = (reached[who] or 0) + 1
	end)
	local entered = 0
	S.Entered:Connect(function(_, _, first)
		entered += if first then 1 else 0
	end)
	local function go(who: any)
		if cfg.gate ~= "" then
			local gate = world.workspace:FindFirstChild("Map"):FindFirstChild("Spot_" .. cfg.gate, true)
			world.move(who, gate.CFrame + r.Vector3.new(0, 3, 2))
			world.run(0.2)
			assert(world.use(who, gate), "The gate does not let anybody in")
		else
			assert(S:Enter(who), "Nobody can go in")
		end
		world.run(0.5)
	end
	go(p)
	assert(S:RoomOf(p) and S:RoomOf(p).id == 1, "One does not begin in the start room")
	assert(p:GetAttribute("Room") == plan.rooms[1].kind, "The attribute Room is missing")
	-- Somebody comes later and is in the same rooms.
	go(q)
	assert(S:Plan() == plan and S:RoomOf(q), "Who comes late is somewhere else")
	local function stand(who: any, room: any)
		world.move(who, corner + r.Vector3.new((room.x + room.wide / 2) * cfg.cell, 3, (room.z + room.deep / 2) * cfg.cell))
		world.run(0.5)
	end
	local had = coins(p)
	for _, room in plan.rooms do
		if room.id ~= plan.finish then
			stand(p, room)
			assert(S:RoomOf(p) and S:RoomOf(p).id == room.id, `Room {room.id} is not recognised`)
			times += 1
		end
	end
	assert(not reached[p], "The finish counts before it is reached")
	stand(p, plan.rooms[plan.finish])
	assert(reached[p] == 1, "Reaching the finish does not count")
	assert(not money or coins(p) - had >= cfg.prize, "The prize was not paid")
	local paid = coins(p)
	stand(p, plan.rooms[1])
	if S:RoomOf(p) then
		stand(p, plan.rooms[plan.finish])
	end
	assert(reached[p] == 1, "The finish counts twice")
	assert(cfg.prize == 0 or not money or coins(p) - paid < cfg.prize, "The prize is paid twice")
	assert(entered >= #plan.rooms, "Not every room said that somebody came in")
	-- Dying brings one out and back in.
	q.Character:FindFirstChildOfClass("Humanoid").Health = 0
	world.run(0.6)
	assert(not S:RoomOf(q), "Whoever died is still inside")
	S:Home(p)
	world.run(0.3)
	assert(not S:RoomOf(p) and p:GetAttribute("Busy") ~= "rooms", "One cannot get out")
	local seed = plan.seed
	go(p)
	assert(cfg.seed > 0 or S:Plan().seed ~= seed, "The next run has the same rooms")
	assert(#world.workspace:FindFirstChild("Rooms"):GetChildren() == #S:Plan().rooms, "Old rooms are left over")
	S:Home(p)
	evidence.rooms, evidence.roomParts, evidence.walked = #plan.rooms, #solid, times
	world.embody(q, spawn)
	q.CharacterAdded.fire(q.Character)
	world.run(0.5)
end

local function shows(cfg: any)
	local S = world.system("core/minigames")
	local late
	local began, ended = 0, 0
	local log: { string } = {}
	S.Began:Connect(function(key)
		began += 1
		table.insert(log, key)
	end)
	S.Ended:Connect(function()
		ended += 1
	end)
	-- Games without code of their own get one here, to see that it is called.
	local called = { begin = 0, step = 0, finish = 0 }
	for _, one in cfg.games do
		pcall(function()
			S:Add(one.key, {
				begin = function()
					called.begin += 1
				end,
				step = function()
					called.step += 1
				end,
				finish = function()
					called.finish += 1
				end,
			})
		end)
	end
	local crowd = {}
	while #crowd + 2 < cfg.minimum do
		table.insert(crowd, world.join(spawn))
	end
	local function playing(): any
		wait("No round begins", cfg.vote + cfg.ready + cfg.results + 10, function()
			if S:Phase() == "Voting" and #S.show.choices > 1 and not S.show.votes[q] then
				assert(ask(q, "minivote", { choice = 2 }), "A vote is refused")
				if S:Phase() == "Voting" then
					assert(not ask(q, "minivote", { choice = 2 }), "The same vote counts twice")
					assert(not ask(q, "minivote", { choice = #S.show.choices + 1 }), "One can vote for what is not offered")
				end
				evidence.votes = (evidence.votes or 0) + 1
			end
			return S:Phase() == "Playing"
		end)
		return cfg.games[S.show.game]
	end
	local game_ = playing()
	assert(not ask(q, "minivote", { choice = 1 }), "One can vote in the middle of a round")
	local place = game_.spot ~= "" and world.workspace:FindFirstChild("Map"):FindFirstChild("Spot_" .. game_.spot, true)
	if place then
		for _, who in { p, q } do
			assert((root(who).Position - place.Position).Magnitude < game_.ring + 12, "A player is not in the arena")
		end
	end
	local had = coins(p)
	-- Who comes now watches. Who leaves wins nothing.
	late = world.join(spawn)
	world.run(0.3)
	assert(not S.show.roles[late] and late:GetAttribute("InGame") == nil, "Who comes late is in the middle of the round")
	assert(not S:Out(late) and not S:Score(late, 1), "Who only watches can score")
	if S:Phase() == "Playing" and S.show.roles[q] == "in" and S.show.roles[p] == "in" then
		world.leave(late)
		local other = world.join(spawn)
		late = other
		-- Dying is out where staying alive is the game, and nowhere else.
		q.Character:FindFirstChildOfClass("Humanoid").Health = 0
		world.run(0.4)
		local alive = game_.win == "last" or game_.win == "survive"
		assert(S.show.roles[q] ~= "in" or not alive, "Whoever died is still in")
		assert(S:Phase() ~= "Playing" or S.show.roles[q] == "in" or alive, "Dying in a race or for points ends it")
	end
	if S:Phase() == "Playing" then
		if game_.win == "points" then
			S:Score(p, 1000)
			assert(p:GetAttribute("Points") >= 1000, "Points are not shown")
		elseif game_.win == "first" or game_.win == "goal" then
			S:Done(p)
		end
	end
	wait("The round does not end", game_.seconds + 5, function()
		return S:Phase() ~= "Playing"
	end)
	assert(table.find(S.show.winners, p), "The one who did everything right has not won: " .. game_.key)
	if money and cfg.prize > 0 then
		assert(coins(p) - had >= cfg.prize, "Winning pays nothing")
	end
	assert(p:GetAttribute("Busy") == nil and p:GetAttribute("InGame") == nil, "Nobody brings the players back")
	assert(client.gui:FindFirstChild("Minigames") and client.gui.Minigames.Enabled, "The winners are not shown")
	world.embody(q, spawn)
	q.CharacterAdded.fire(q.Character)
	-- The next round has the late one in it and is another game.
	local nextOne = playing()
	assert(S.show.roles[late] == "in", "Who came late is not in the next round")
	assert(#cfg.games < 2 or nextOne ~= game_ or #S.show.played < 2, "The same game comes twice in a row")
	assert(began == 2 and ended == 1, "Rounds are counted wrongly")
	-- Everybody leaves in the middle, the server goes on.
	world.leave(late)
	S:Stop({})
	world.run(0.3)
	assert(S:Phase() == "Results", "A round cannot be ended from outside")
	for _, one in crowd do
		world.leave(one)
	end
	evidence.games, evidence.rounds, evidence.called = #cfg.games, log, called
end

if config.systems["world/placing"] then
	plots(config.systems["world/placing"])
end
if config.systems["world/rooms"] then
	rooms(config.systems["world/rooms"])
end
if config.systems["core/minigames"] then
	shows(config.systems["core/minigames"])
end
assert(#world.errors == 0, tostring(world.errors[1]))
assert(#world.warnings == 0, tostring(world.warnings[1]))
print("RISEBRICK_MODULES " .. serde.encode("json", evidence))
