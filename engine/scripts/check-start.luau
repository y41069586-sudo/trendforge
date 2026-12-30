--!strict
-- The first three minutes of somebody who has never seen the game. The bot only
-- reacts to what is on the screen: it walks to the marked goal, to the next gate
-- of a route or to the nearest thing it can use, at walking speed. It measures
-- when a goal is visible and when the game first gives something back.
local process = require("@lune/process")
local serde = require("@lune/serde")
local emulator = require("./emulator")
local clients = require("./client")
local duels = require("./duel")
local flights = require("./flee")
local eyes = require("./eye")
local crews = require("./crew")
local world = emulator.open(process.args[1])
local r = emulator.roblox
local function done(result: any)
	print("RISEBRICK_START " .. serde.encode("json", result))
end

world.boot()
local spawn = world.workspace:FindFirstChild("SpawnLocation").CFrame + r.Vector3.new(0, 3, 0)
local p = world.join(spawn)
local client = clients.attach(world, p)
world.run(1)
world.enter({ p })
world.run(1)
client.click("PLAY")
client.settle()
-- What stands right in front of the camera on the first look.
local deck = client.system("vehicle/deck")
local first = eyes.follow(world, p, r, p:GetAttribute("StartZoom") or 0)
local lens = world.workspace.CurrentCamera
-- Whoever drives from the first second sees what the camera of that vehicle shows.
if p.Character:FindFirstChildOfClass("Humanoid").SeatPart and lens.CameraType == r.Enum.CameraType.Scriptable then
	first.frame, first.inside = lens.CFrame, nil
end
local covered, by = eyes.covered(first, r, 10, deck and deck.cfg and deck.cfg.deck)
local function look(result: any)
	result.firstViewCovered, result.firstViewBy = math.round(covered * 100), by
	done(result)
end
local root = world.game:GetService("ReplicatedStorage").Trendforge
local feel = client.system("fx/feel")
if not feel then
	-- Without feedback events there is nothing to time.
	look({ newcomerMeasured = 0 })
	return
end
local prizes = { collect = true, coins = true, reward = true, open = true, gate = true, lap = true, finish = true }
local begin = world.now
local first, second, kind, uses = nil :: number?, nil :: number?, nil :: string?, 0
local before: string? = nil
local function reward(name: string)
	if not first then
		first, kind = world.now - begin, name
	elseif name ~= kind and not second and world.now - begin > first + 0.5 then
		second = world.now - begin
	end
end
feel.Played:Connect(function(name)
	if prizes[name] then
		reward(name)
	end
end)

local function reading(): string?
	for _, box in client.rects(667, 375) do
		if box.text ~= "" and (box.name:match("^Status%.Goal%.Title") or box.name:match("^Run%.")) then
			return box.text
		end
	end
	return nil
end
local shown: number? = nil
-- A button that says something new asks for something new.
local tired: { [any]: { [string]: number } } = {}
local function pressed(prompt: any): number
	return (tired[prompt] or {})[prompt.ActionText] or 0
end
-- What the game has counted for this player so far.
local function counts(): string
	local out = {}
	for name, value in p:GetAttributes() do
		if typeof(value) == "number" then
			table.insert(out, `{name}={value}`)
		end
	end
	table.sort(out)
	return table.concat(out, ";")
end
-- Where a newcomer would go now, and what they can use there.
local function target(): (any, any, boolean?)
	local here = p.Character.PrimaryPart.Position
	local at = p:GetAttribute("GoalAt") or root:GetAttribute("GoalAt")
	if not at then
		local marker = client.gui:FindFirstChild("Run") and client.gui.Run:FindFirstChildOfClass("BillboardGui")
		if marker and marker.Enabled and marker.Adornee then
			return marker.Adornee.Position, nil, true
		end
	end
	local best, reach = nil :: any, math.huge
	for _, prompt in world.prompts do
		local part = prompt.Parent
		if part and prompt.Enabled and part:IsA("BasePart") and pressed(prompt) < 2 then
			local distance = (part.Position - (at or here)).Magnitude
			if distance < reach and (not at or distance < 18) then
				best, reach = prompt, distance
			end
		end
	end
	if best and (not at or (at - here).Magnitude < 20) then
		return best.Parent.Position, best
	end
	return at, nil
end
-- Where enemies stand, a newcomer presses the big button too.
local duel = duels(world, p, r, 0.5, function(special)
	client.press(if special then "Special" else "Strike")
	client.press(if special then "Special" else "Strike", true)
end)
local flight = flights(world, p, r, 0.7, function()
	client.press("Sprint")
end)
-- A plane with a crew: whoever sits at the wheel uses its levers.
local crew = crews(world, r)
local speed = 16
local friends: { any } = {}
local stuck = "nothing to do"
-- The first reward gets three minutes, the next one a minute more.
local function last(): number
	return if first then math.min(180, first + 60) else 180
end
while world.now - begin < last() and not second do
	-- Some games only work with others. Then three friends join and come along.
	if not first and #friends == 0 and world.now - begin > 60 then
		for i = 1, 3 do
			friends[i] = world.join(p.Character.PrimaryPart.CFrame)
		end
	end
	for _, friend in friends do
		world.move(friend, p.Character.PrimaryPart.CFrame)
	end
	local text = reading()
	if text then
		shown = shown or world.now - begin
		-- A new line on the goal card is progress too, counters and clocks are not.
		local plain = text:gsub("[%d%p]", "")
		if before and plain ~= before then
			reward("goal")
		end
		before = plain
	end
	stuck = text or "an unnamed place"
	if duel and duel.step() or flight and flight.step() then
		uses += 1
		continue
	end
	if crew and crew.deck:Pilot() == p then
		crew.steer(p)
		world.run(0.25)
		continue
	end
	local goal, prompt, through = target()
	if not goal then
		world.run(1)
		continue
	end
	local here = p.Character.PrimaryPart.Position
	-- A plane at the goal gets boarded and flown to wherever the goal leads next.
	if (goal - here).Magnitude < 6 then
		for _, seat in world.workspace:GetDescendants() do
			if seat.ClassName == "Seat" and seat:GetAttribute("Flight") and not seat.Occupant and (seat.Position - goal).Magnitude < 1 then
				world.sit(p, seat)
				world.run(1)
				-- Rolling to take-off speed and climbing out.
				world.run(4)
				world.fly(p, seat, p:GetAttribute("GoalAt") or goal, 8)
				goal = nil
				break
			end
		end
	end
	if not goal then
		uses += 1
		while not second and world.now - begin < last() do
			local h = p.Character:FindFirstChildOfClass("Humanoid")
			world.fly(p, h.SeatPart, p:GetAttribute("GoalAt"), 8)
		end
		continue
	end
	if flight and not p:GetAttribute("Flying") then
		goal = flight.around(goal)
	end
	local way = goal - here
	local left = way.Magnitude
	-- Paths bend, so walking takes a fifth longer than the straight line.
	if left > 3 or through then
		local step = math.min(if through then left + 3 else left - 1, speed * 0.25 / 1.2)
		world.move(p, here + way.Unit * step)
		world.run(0.25)
	else
		world.run(0.25)
	end
	if prompt and (prompt.Parent.Position - p.Character.PrimaryPart.Position).Magnitude < 7 then
		uses += 1
		local label, was = prompt.ActionText, counts()
		world.run(0.4)
		world.use(p, prompt.Parent)
		tired[prompt] = tired[prompt] or {}
		-- Three folds, ten strikes: as long as something counts on, one goes on.
		tired[prompt][label] = (tired[prompt][label] or 0) + (if counts() == was then 1 else 0.2)
	end
end
assert(#world.errors == 0, tostring(world.errors[1]))
-- A game without a stated goal may be a deliberate sandbox. One that names a goal
-- and then never reacts is broken.
assert(first or not shown, `A newcomer follows the goal for three minutes and nothing happens. Last goal: {stuck}`)
look({
	newcomerMeasured = 1,
	firstGoalSeconds = if shown then math.floor(shown * 10) / 10 else -1,
	firstRewardSeconds = if first then math.floor(first * 10) / 10 else -1,
	secondRewardSeconds = if second then math.floor(second * 10) / 10 else -1,
	newcomerUses = uses,
	newcomerNeededTeam = if #friends > 0 then 1 else 0,
})
