--!strict
-- Lays the tracks and moves what runs on them. The server moves the cars, whoever sits in them goes along.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
type Car = { model: Model, root: BasePart, seats: { Seat } }
type Line = { key: string, cfg: any, track: any, marks: { number }, stops: { number }, names: { string }, cars: { Car }, way: number, v: number, side: number, state: string, till: number?, rides: { [Player]: boolean }, calls: { { share: number, fn: (string) -> () } }, goal: number, began: number }
local lines: { [string]: Line } = {}
local function find(key: string): Line
	return assert(lines[key], "There is no track " .. key)
end
local function place(l: Line)
	for i, car in l.cars do
		local pose = S.rules.pose(l.track, l.way - (i - 1) * l.cfg.gap * l.side, l.v)
		if l.side < 0 then
			pose *= CFrame.Angles(0, math.pi, 0)
		end
		car.model:PivotTo(pose)
		car.root.AssemblyLinearVelocity = pose.LookVector * l.v
		car.root.AssemblyAngularVelocity = Vector3.zero
	end
end
--- Everybody who sits on it.
function S:Riders(key: string): { Player }
	local out = {}
	for p in find(key).rides do
		table.insert(out, p)
	end
	return out
end
--- {share, speed, at, state}: where its first car is, 0 to 1.
function S:Where(key: string): any
	local l = find(key)
	return { share = l.way / l.track.all, speed = l.v, at = (S.rules.on(l.track, l.way)), state = l.state }
end
--- Calls fn(track) whenever the first car passes a share of the way.
function S:Mark(key: string, share: number, fn: (string) -> ())
	table.insert(find(key).calls, { share = share, fn = fn })
end
--- Starts now, whoever sits in it.
function S:Go(key: string)
	local l = find(key)
	if l.state ~= "runs" then
		l.state, l.till, l.began = "runs", nil, l.way
		l.v = if S.rules.drops(l.cfg) then l.cfg.speed else l.v
		S.Started:Fire(key)
	end
end
--- Stands still where it is until it is told to go.
function S:Stop(key: string)
	local l = find(key)
	l.state, l.v, l.till = "held", 0, nil
	place(l)
end
--- The speed of a cart, for own levers and motors.
function S:Speed(key: string, speed: number)
	local l = find(key)
	l.goal = math.max(0, speed)
	if speed > 0 and l.state ~= "runs" then
		S:Go(key)
	end
end
function S:Out(p: Player)
	local _, human = S.kit:Body(p)
	if human and human.SeatPart then
		human.Sit = false
	end
end
local function count(l: Line)
	local now: { [Player]: boolean } = {}
	for _, car in l.cars do
		for _, seat in car.seats do
			local h = seat.Occupant
			local p = if h and h.Parent then Players:GetPlayerFromCharacter(h.Parent :: Model) else nil
			if p then
				now[p] = true
				if not l.rides[p] then
					l.rides[p] = true
					p:SetAttribute("OnRails", l.key)
					S.Boarded:Fire(p, l.key)
				end
			end
		end
	end
	for p in table.clone(l.rides) do
		if not now[p] then
			l.rides[p] = nil
			p:SetAttribute("OnRails", nil)
			S.Left:Fire(p, l.key)
		end
	end
end
local function arrive(l: Line, i: number)
	l.v, l.state = 0, "waits"
	l.way = l.stops[i]
	l.till = os.clock() + l.cfg.wait
	S.Arrived:Fire(l.key, l.names[i])
	local whole = not l.cfg.closed or i == 1
	for p in if whole then table.clone(l.rides) else {} do
		S.rewards:Count(p, "Rides", 1)
		if #l.cfg.gives > 0 then
			S.prizes:Give(p, l.cfg.gives, false)
		end
		S.Finished:Fire(p, l.key)
	end
	if not l.cfg.closed then
		local onward = S.rules.stop(l.stops, l.track.all, false, l.way, l.side)
		if not onward then
			l.side = -l.side
		end
	end
	place(l)
end
local function beat(l: Line, dt: number)
	if l.state == "waits" then
		local wanted = l.cfg.always or next(l.rides) ~= nil
		if not wanted then
			l.till = nil
		elseif not l.till then
			l.till = os.clock() + l.cfg.wait
		elseif os.clock() >= l.till and l.cfg.kind ~= "cart" then
			S:Go(l.key)
		end
		return
	elseif l.state ~= "runs" then
		return
	end
	local stop, left = S.rules.stop(l.stops, l.track.all, l.cfg.closed, l.way, l.side)
	if l.cfg.kind == "cart" then
		l.v += math.clamp(l.goal - l.v, -40 * dt, 25 * dt)
		if l.goal == 0 and l.v <= 0 then
			l.state = "held"
			return
		end
	else
		local _, way = S.rules.on(l.track, l.way)
		l.v = S.rules.speed(l.cfg.kind, l.cfg, l.v, way.Y * l.side, left, dt)
	end
	local step = l.v * dt
	local before = l.way
	local there = stop ~= nil and left <= step
	l.way += math.min(step, left) * l.side
	if l.cfg.closed then
		l.way %= l.track.all
	end
	for _, call in l.calls do
		local at = call.share * l.track.all
		local far = (at - before) * l.side
		far = if l.cfg.closed then far % l.track.all else far
		if far > 0 and far <= math.min(step, left) + 1e-6 then
			task.spawn(call.fn, l.key)
		end
	end
	if there and stop then
		arrive(l, stop)
	else
		place(l)
	end
end
local function lay(l: Line)
	local c = l.cfg
	local folder = Instance.new("Folder")
	folder.Name = "Track_" .. l.key
	folder.Parent = S.kit.folder
	local rail, tie = Color3.fromHex(c.rail), Color3.fromHex(c.tie)
	local long = 4
	local n = math.max(1, math.ceil(l.track.all / long))
	for i = 0, n - 1 do
		local a, b = S.rules.on(l.track, i / n * l.track.all), S.rules.on(l.track, if c.closed then (i + 1) / n * l.track.all % l.track.all else (i + 1) / n * l.track.all)
		local middle = CFrame.lookAt(a:Lerp(b, 0.5), b)
		for _, side in { -1, 1 } do
			local bar = S.kit:Part("Rail", Vector3.new(0.3, 0.3, (b - a).Magnitude + 0.25), middle * CFrame.new(side * c.gauge / 2, -0.15, 0), rail, folder)
			bar.Material = Enum.Material.Metal
		end
		local plank = S.kit:Part("Tie", Vector3.new(c.gauge + 1.2, 0.25, 0.8), middle * CFrame.new(0, -0.42, 0), tie, folder)
		plank.Material = Enum.Material.Wood
		local ground = S.kit:Ground(a)
		if i % 3 == 0 and a.Y - ground.Y > 2.5 then
			local high = a.Y - ground.Y - 0.5
			for _, side in { -1, 1 } do
				local post = S.kit:Part("Post", Vector3.new(0.5, high, 0.5), CFrame.new(ground + Vector3.new(0, high / 2, 0)) * CFrame.Angles(0, math.atan2(-middle.LookVector.X, -middle.LookVector.Z), 0) * CFrame.new(side * c.gauge / 2, 0, 0), tie, folder)
				post.Material = Enum.Material.Wood
			end
		end
	end
end
local function car(l: Line): Car
	local c = l.cfg
	local model: Model
	if c.model ~= "" then
		model = S.kit:Make(c.model, CFrame.new(), c.scale, false)
	else
		model = Instance.new("Model")
		local root = S.kit:Part("Root", Vector3.new(1, 1, 1), CFrame.new(), Color3.new(), model)
		root.Transparency = 1
		model.PrimaryPart = root
		S.kit:Part("Floor", Vector3.new(c.gauge + 1, 0.4, c.gap * 0.8), CFrame.new(0, 0.9, 0), Color3.fromHex(c.tie), model)
		for _, side in { -1, 1 } do
			S.kit:Part("Side", Vector3.new(0.3, 1.5, c.gap * 0.8), CFrame.new(side * (c.gauge / 2 + 0.5), 1.8, 0), Color3.fromHex(c.tie), model)
			S.kit:Part("End", Vector3.new(c.gauge + 1, 1.5, 0.3), CFrame.new(0, 1.8, side * c.gap * 0.4), Color3.fromHex(c.tie), model)
			for _, z in { -1, 1 } do
				local wheel = S.kit:Part("Wheel", Vector3.new(0.35, 1.1, 1.1), CFrame.new(side * c.gauge / 2, 0.55, z * c.gap * 0.26), Color3.fromHex(c.rail), model)
				wheel.Shape = Enum.PartType.Cylinder
				wheel.Material = Enum.Material.Metal
			end
		end
		model.Parent = S.kit.folder
	end
	model.Name = "Car_" .. l.key
	local root = model.PrimaryPart :: BasePart
	local seats = {}
	for k, at in c.seats do
		local seat = Instance.new("Seat")
		seat.Name = "Seat" .. k
		seat.Size = Vector3.new(1.6, 0.4, 1.6)
		seat.CFrame = root.CFrame * CFrame.new(at[1], at[2], at[3])
		seat.Transparency = 1
		seat.CanCollide, seat.CanTouch, seat.CanQuery = false, false, false
		seat.Parent = model
		seats[k] = seat
	end
	-- One loose body of welded parts: its way is sent smoothly to every device.
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and part ~= root then
			local weld = Instance.new("WeldConstraint")
			weld.Part0, weld.Part1 = root, part
			weld.Parent = part
			part.Massless = true
		end
	end
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored = false
			part.CanCollide = false
		end
	end
	root.CustomPhysicalProperties = PhysicalProperties.new(1, 0, 0)
	S.zones:Prompt(root, S.cfg.enter, function(p: Player)
		local _, human = S.kit:Body(p)
		if not human or human.SeatPart or l.state == "runs" and l.v > 12 then
			return
		end
		for _, seat in seats do
			if not seat.Occupant then
				seat:Sit(human)
				return
			end
		end
	end, 12, 0)
	return { model = model, root = root, seats = seats }
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/rails"]
	S.kit = ctx.systems["core/kit"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Boarded, S.Left, S.Started, S.Arrived, S.Finished = signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	S.rewards:Track("Rides")
end
function S:Start()
	for _, one in S.cfg.tracks do
		local points, names = {}, {}
		for name in string.gmatch(one.spots, "%S+") do
			table.insert(names, name)
			local high = one.heights[#names] or one.heights[#one.heights] or 1
			table.insert(points, S.kit:Spot(name).Position + Vector3.new(0, high, 0))
		end
		assert(#points >= 2, `The track {one.key} needs two spots at least`)
		local track, marks = S.rules.track(points, one.closed)
		local l: Line = { key = one.key, cfg = one, track = track, marks = marks, stops = {}, names = {}, cars = {}, way = 0, v = 0, side = 1, state = "waits", till = nil, rides = {}, calls = {}, goal = 0, began = 0 }
		for i, name in names do
			if (one.stops == "" and (i == 1 or (not one.closed and i == #names))) or table.find(string.split(one.stops, " "), name) then
				table.insert(l.stops, marks[i])
				table.insert(l.names, name)
			end
		end
		assert(#l.stops > 0, `The stops of {one.key} are not on its track`)
		l.way = l.stops[1]
		lines[one.key] = l
		if one.drawn then
			lay(l)
		end
		for _ = 1, one.cars do
			table.insert(l.cars, car(l))
		end
		for _, each in l.cars do
			if each.root:CanSetNetworkOwnership() then
				each.root:SetNetworkOwner(nil)
			end
		end
		place(l)
	end
	local seen = 0
	RunService.Heartbeat:Connect(function(dt: number)
		seen += dt
		for _, l in lines do
			beat(l, math.min(dt, 0.2))
			if seen > 0.2 then
				count(l)
			end
			if l.state ~= "runs" then
				-- Loose cars would roll or fall while they wait.
				place(l)
			end
		end
		if seen > 0.2 then
			seen = 0
		end
	end)
end
return S
