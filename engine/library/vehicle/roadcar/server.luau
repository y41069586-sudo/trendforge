--!strict
-- Cars people get into. The server moves them, so nobody drives through walls.
local Players = game:GetService("Players")
local S = {} :: any
type Car = { name: string, model: Model, home: any, state: any, seats: { Seat }, door: BasePart, x: number, y: number, heard: number, there: boolean, ride: { [Player]: number } }
local cars: { [string]: Car } = {}
local tick = 1 / 30

local function driver(car: Car): Player?
	local h = car.seats[1].Occupant
	return if h and h.Parent then Players:GetPlayerFromCharacter(h.Parent :: Model) else nil
end
local function turned(s: any): CFrame
	return CFrame.new(s.x, s.y, s.z) * CFrame.Angles(0, -s.yaw, 0)
end
function S:Pose(name: string): CFrame?
	local car = cars[name]
	return if car then turned(car.state) else nil
end
function S:State(name: string): any
	return cars[name] and cars[name].state
end
function S:Path(): any
	return S.path
end
-- In which car somebody sits, and on which seat.
function S:Seated(p: Player): (string?, number?)
	for name, car in cars do
		if car.ride[p] then
			return name, car.ride[p]
		end
	end
	return nil, nil
end
function S:Home(name: string)
	local car = cars[name]
	if car then
		car.state = S.rules.new(car.home[1], car.home[2], car.home[3], car.home[4])
		car.there = false
		car.model:PivotTo(turned(car.state))
	end
end
local function enter(car: Car, p: Player)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if not h or h.Sit then
		return
	end
	for _, seat in car.seats do
		if not seat.Occupant then
			seat:Sit(h)
			return
		end
	end
end
local function out(car: Car, p: Player)
	car.ride[p] = nil
	p:SetAttribute("Driving", nil)
	p:SetAttribute("CarSpeed", nil)
	car.x, car.y = 0, 0
	S.net:Send(p, "car-out", {})
	S.Left:Fire(p, car.name)
	local character = p.Character
	local root = character and character.PrimaryPart
	-- Whom the game has taken elsewhere stays there.
	if character and root and (root.Position - turned(car.state).Position).Magnitude < 30 then
		-- Beside the door, on the pavement or the road, never on the roof.
		local side = if turned(car.state):PointToObjectSpace(root.Position).X < 0 then -1 else 1
		task.delay(0.1, function()
			if character.Parent then
				character:PivotTo(turned(car.state) * CFrame.new(side * (S.cfg.wide / 2 + 2.4), 3.2, 0))
			end
		end)
	end
end
function S:Out(p: Player)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if h and S:Seated(p) then
		h.Sit = false
	end
end
local function count(car: Car)
	local now: { [Player]: number } = {}
	for i, seat in car.seats do
		local h = seat.Occupant
		local p = if h and h.Parent then Players:GetPlayerFromCharacter(h.Parent :: Model) else nil
		if p then
			now[p] = i
			if not car.ride[p] then
				car.ride[p] = i
				p:SetAttribute("Driving", i == 1)
				S.net:Send(p, "car-in", { name = car.name, seat = i })
				S.Entered:Fire(p, car.name)
			end
		end
	end
	for p in car.ride do
		if not now[p] then
			if p.Parent then
				out(car, p)
			else
				car.ride[p] = nil
			end
		end
	end
	;(car.door:FindFirstChildOfClass("ProximityPrompt") :: ProximityPrompt).Enabled = car.seats[#car.seats].Occupant == nil
end
local function drive(car: Car)
	local s = car.state
	if car.x == 0 and car.y == 0 and math.abs(s.v) < 0.05 then
		s.v, s.steer = 0, s.steer * 0.8
		return
	end
	-- Whoever says nothing for a while has let go of the pedals.
	if os.clock() - car.heard > 0.9 then
		car.x, car.y = 0, 0
	end
	local params = RaycastParams.new()
	local skip: { Instance } = { car.model }
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(skip, p.Character)
		end
	end
	params.FilterDescendantsInstances = skip
	params.FilterType = Enum.RaycastFilterType.Exclude
	local half: number, wide: number = S.cfg.long / 2, S.cfg.wide / 2
	local who = driver(car)
	local cfg = if who then S.rules.tuned(S.cfg, who:GetAttribute("TuneSpeed"), who:GetAttribute("TunePull")) else S.cfg
	local hit = S.rules.step(s, tick, car.x, car.y, cfg, function(dx: number, dz: number, far: number): number?
		local best: number? = nil
		local way = Vector3.new(dx, 0, dz) * (half + far)
		for _, side in { -1, 0, 1 } do
			-- High enough for a kerb, low enough for a bench.
			local from = Vector3.new(s.x - dz * side * wide * 0.92, s.y + 2.1, s.z + dx * side * wide * 0.92)
			local found = workspace:Raycast(from, way, params)
			if found then
				local room = (found.Position - from).Magnitude - half
				best = math.min(best or room, room)
			end
		end
		return best
	end)
	if hit > 6 then
		local p = driver(car)
		if p then
			S.net:Send(p, "car-bump", { v = hit })
			S.Bumped:Fire(p, hit)
		end
	end
	-- Up a kerb and a ramp.
	local floor = workspace:Raycast(Vector3.new(s.x, s.y + 4, s.z), Vector3.new(0, -12, 0), params)
	if floor then
		s.y += math.clamp(floor.Position.Y - s.y, -8 * tick, 8 * tick)
	end
	car.model:PivotTo(turned(s))
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/roadcar"]
	S.net = ctx.systems["core/net"]
	S.zones = ctx.systems["world/triggers"]
	S.models = ctx.systems["world/models"]
	S.path = if #cfg.route > 1 then S.rules.path(cfg.route) else nil
	for _, name in { "Entered", "Left", "Arrived", "Bumped" } do
		S[name] = ctx.shared["core/signal"].new()
	end
	S.net:Bind("car", { x = { kind = "number", min = -1, max = 1 }, y = { kind = "number", min = -1, max = 1 } }, function(p, d)
		for _, car in cars do
			if car.ride[p] == 1 then
				car.x, car.y, car.heard = d.x, d.y, os.clock()
				return true
			end
		end
		return false
	end)
	S.net:Bind("car-out", {}, function(p)
		S:Out(p)
		return true
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	local folder = Instance.new("Folder")
	folder.Name = "Cars"
	folder.Parent = workspace
	local goal = if S.cfg.goal ~= "" then map:FindFirstChild("Spot_" .. S.cfg.goal, true) else nil
	for i, row in S.cfg.cars do
		local spot = assert(map:FindFirstChild("Spot_" .. row.spot, true), "vehicle/roadcar needs the spot " .. row.spot) :: BasePart
		local look = spot.CFrame.LookVector
		-- Spots are three studs above the ground.
		local home = { spot.Position.X, spot.Position.Y - 3, spot.Position.Z, math.atan2(look.X, -look.Z) }
		local model = S.models:Make(row.model, {})
		model.Name = "Car" .. i
		model:SetAttribute("Car", row.name)
		local seats: { Seat } = {}
		for k, at in S.cfg.seats do
			local seat = Instance.new("Seat")
			seat.Name = "Seat" .. k
			seat.Size = Vector3.new(1.6, 0.4, 1.6)
			seat.CFrame = model:GetPivot() * CFrame.new(at[1], at[2], at[3])
			seat.Transparency = 1
			seat.Anchored, seat.CanCollide, seat.CanTouch, seat.CanQuery = true, false, false, false
			seat.Parent = model
			seats[k] = seat
		end
		local door = Instance.new("Part")
		door.Name = "Door"
		door.Size = Vector3.new(1, 3, 3)
		door.Transparency = 1
		door.Anchored, door.CanCollide, door.CanTouch, door.CanQuery = true, false, false, false
		door.CFrame = model:GetPivot() * CFrame.new(-S.cfg.wide / 2, 3, 0)
		door.Parent = model
		model.Parent = folder
		local car: Car = { name = row.name, model = model, home = home, state = S.rules.new(home[1], home[2], home[3], home[4]), seats = seats, door = door, x = 0, y = 0, heard = 0, there = false, ride = {} }
		cars[row.name] = car
		S:Home(row.name)
		S.zones:Prompt(door, S.cfg.enter, function(p: Player)
			enter(car, p)
		end, 11, 0).RequiresLineOfSight = false
	end
	local passed, sent = 0, 0
	while true do
		task.wait(tick)
		passed += tick
		for _, car in cars do
			count(car)
			drive(car)
			local p = driver(car)
			if p and goal and not car.there then
				local at = (goal :: BasePart).Position
				if (Vector3.new(at.X - car.state.x, 0, at.Z - car.state.z)).Magnitude < S.cfg.near and math.abs(car.state.v) < 14 then
					car.there = true
					S.Arrived:Fire(p, car.name)
				end
			end
		end
		if passed - sent > 0.066 then
			sent = passed
			for i, row in S.cfg.cars do
				local car = cars[row.name]
				if next(car.ride) or math.abs(car.state.v) > 0.05 then
					local s = car.state
					S.net:Send("all", "car-state", { i = i, x = s.x, y = s.y, z = s.z, yaw = s.yaw, v = s.v, steer = s.steer })
					for p in car.ride do
						p:SetAttribute("CarSpeed", math.round(math.abs(s.v)))
					end
				end
			end
		end
	end
end
return S
