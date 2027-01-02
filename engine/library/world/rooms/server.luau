--!strict
-- Builds the map that the rules drew, lets people in at a gate and knows who is
-- in which room. When the last one is out, the next ones find other rooms.
local Players = game:GetService("Players")
local S = {} :: any
type Inside = { room: number, seen: { [number]: boolean }, count: number, done: boolean, since: number }
local inside: { [Player]: Inside } = {}
local kinds: { [string]: any } = {}
local plan: any
local folder: Folder?
local corner = Vector3.zero
local gate: BasePart?
local used = false
local building = false
local wall = 1

local function body(p: Player): BasePart?
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	return if h and h.Health > 0 and root and root:IsA("BasePart") then root else nil
end
local function part(parent: Instance, name: string, at: Vector3, size: Vector3, color: string, material: string): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	p.Size = size
	p.Position = corner + at
	p.Color = Color3.fromHex(color)
	p.Material = (Enum.Material :: any)[material]
	p.TopSurface, p.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end
-- One wall of a room with its openings. `along` runs from 0 to the length.
local function side(parent: Instance, room: any, kind: any, way: number)
	local cell, high, door, top = S.cfg.cell, S.cfg.height, S.cfg.door, S.cfg.height * 0.72
	local d = S.rules.ways[way]
	local flat = d[1] ~= 0
	local long = (if flat then room.deep else room.wide) * cell
	local x0, z0 = room.x * cell, room.z * cell
	local function slab(from: number, to: number, low: number, up: number)
		if to - from < 0.05 or up - low < 0.05 then
			return
		end
		local mid = (from + to) / 2
		local fixed = if d[1] > 0 then room.wide * cell - wall / 2 elseif d[2] > 0 then room.deep * cell - wall / 2 else wall / 2
		local at = if flat then Vector3.new(x0 + fixed, (low + up) / 2, z0 + mid) else Vector3.new(x0 + mid, (low + up) / 2, z0 + fixed)
		-- Where two walls meet, one of them ends before the other.
		local short = if flat then 0 else wall
		if not flat then
			if from <= 0 then
				from += short
			end
			if to >= long then
				to -= short
			end
			at = Vector3.new(x0 + (from + to) / 2, at.Y, at.Z)
		end
		local size = if flat then Vector3.new(wall, up - low, to - from) else Vector3.new(to - from, up - low, wall)
		part(parent, "Wall", at, size, kind.wall, kind.wallMaterial)
	end
	local cuts = {}
	for _, one in plan.doors do
		local e = S.rules.ways[one.way]
		local x, z, w = one.x, one.z, one.way
		if one.b == room.id then
			x, z, w = x + e[1], z + e[2], (one.way + 1) % 4 + 1
		elseif one.a ~= room.id then
			continue
		end
		if w == way then
			table.insert(cuts, ((if flat then z - room.z else x - room.x) + 0.5) * cell)
		end
	end
	table.sort(cuts)
	local from = 0
	for _, at in cuts do
		slab(from, at - door / 2, 0, high)
		slab(at - door / 2, at + door / 2, top, high)
		from = at + door / 2
	end
	slab(from, long, 0, high)
end
local function raise(room: any, parent: Instance)
	local kind = kinds[room.kind]
	local cell, high = S.cfg.cell, S.cfg.height
	local model = Instance.new("Folder")
	model.Name = `Room{room.id}`
	model:SetAttribute("Kind", room.kind)
	model:SetAttribute("Depth", room.depth)
	local wide, deep = room.wide * cell, room.deep * cell
	local x, z = room.x * cell + wide / 2, room.z * cell + deep / 2
	part(model, "Floor", Vector3.new(x, -0.5, z), Vector3.new(wide, 1, deep), kind.floor, kind.floorMaterial)
	if not kind.open then
		part(model, "Ceiling", Vector3.new(x, high + 0.5, z), Vector3.new(wide, 1, deep), kind.wall, kind.wallMaterial)
	end
	for way = 1, 4 do
		side(model, room, kind, way)
	end
	if kind.light > 0 then
		local lamp = part(model, "Lamp", Vector3.new(x, high - 0.3, z), Vector3.new(4, 0.4, 2), kind.glow, "Neon")
		lamp.CanCollide = false
		local light = Instance.new("PointLight")
		light.Color = Color3.fromHex(kind.glow)
		light.Brightness = kind.light * 2
		light.Range = math.clamp(math.max(wide, deep) * 0.9, 12, 60)
		light.Shadows = false
		light.Parent = lamp
	end
	local things = {}
	for _, thing in kind.things do
		table.insert(things, { name = thing.model, count = thing.count, near = thing.near, span = S.models:Span(thing.model) * thing.scale })
	end
	local scale: { [string]: number } = {}
	for _, thing in kind.things do
		scale[thing.model] = thing.scale
	end
	for _, spot in S.rules.furnish(plan, room, cell, things) do
		local one = S.models:Make(spot.name, { scale = scale[spot.name] })
		one:PivotTo(CFrame.new(corner + Vector3.new(room.x * cell + spot.x, 0, room.z * cell + spot.z)) * CFrame.Angles(0, math.rad(spot.turn), 0))
		one.Parent = model
	end
	model.Parent = parent
end
local function start(): CFrame
	local room, cell = plan.rooms[1], S.cfg.cell
	local at = corner + Vector3.new((room.x + room.wide / 2) * cell, 3.5, (room.z + room.deep / 2) * cell)
	for _, door in plan.doors do
		if door.a == 1 then
			local d = S.rules.ways[door.way]
			return CFrame.lookAlong(at, Vector3.new(d[1], 0, d[2]))
		end
	end
	return CFrame.new(at)
end
local function put(p: Player, n: number)
	local character = p.Character
	if character then
		-- Nobody lands on somebody else.
		character:PivotTo(start() * CFrame.new(((n % 3) - 1) * 3, 0, math.floor(n / 3) % 3 * 3))
	end
end
--- Builds the rooms anew. Whoever is inside begins again at the start.
function S:Build(seed: number?): any
	while building do
		task.wait()
	end
	building = true
	local wanted = seed or (if S.cfg.seed > 0 then S.cfg.seed else S.vary:NextInteger(1, 2 ^ 30))
	local ok, made = pcall(S.rules.make, S.cfg, wanted)
	if not ok then
		building = false
		error(made, 2)
	end
	local old = folder
	plan = made
	local fresh = Instance.new("Folder")
	fresh.Name = "Rooms"
	fresh:SetAttribute("Seed", wanted)
	for i, room in plan.rooms do
		raise(room, fresh)
		if i % 4 == 0 then
			task.wait()
		end
	end
	if old then
		old:Destroy()
	end
	fresh.Parent = workspace
	folder = fresh
	used = false
	building = false
	local n = 0
	for p in inside do
		inside[p] = { room = 0, seen = {}, count = 0, done = false, since = os.clock() }
		put(p, n)
		n += 1
	end
	S.Built:Fire(plan)
	return plan
end
local function out(p: Player)
	if inside[p] then
		inside[p] = nil
		p:SetAttribute("Room", nil)
		p:SetAttribute("RoomNumber", nil)
		if p:GetAttribute("Busy") == "rooms" then
			p:SetAttribute("Busy", nil)
		end
		S.Left:Fire(p)
	end
end
--- Takes somebody to the start. Who comes late joins the ones who are in there.
function S:Enter(p: Player): boolean
	if inside[p] or building or not body(p) or (p:GetAttribute("Busy") ~= nil and p:GetAttribute("Busy") ~= "rooms") then
		return false
	end
	if not plan or (used and next(inside) == nil) then
		S:Build()
		if inside[p] or not body(p) then
			return false
		end
	end
	local n = 0
	for _ in inside do
		n += 1
	end
	used = true
	inside[p] = { room = 0, seen = {}, count = 0, done = false, since = os.clock() }
	p:SetAttribute("Busy", "rooms")
	put(p, n)
	return true
end
--- Back to where they came in.
function S:Home(p: Player)
	out(p)
	local character = p.Character
	local to = gate or workspace:FindFirstChildWhichIsA("SpawnLocation", true)
	if character and to and body(p) then
		-- A spot is already as high as the middle of somebody who stands there.
		character:PivotTo(to.CFrame + Vector3.new(0, if gate then 0.5 else 3.5, 0))
	end
end
function S:Inside(): { Player }
	local list = {}
	for p in inside do
		table.insert(list, p)
	end
	return list
end
function S:Plan(): any
	return plan
end
--- The room somebody is in, or nil outside.
function S:RoomOf(p: Player): any
	local state = inside[p]
	return state and plan.rooms[state.room]
end
--- The middle of every room of this kind, on its floor, to put something there.
function S:Places(key: string): { CFrame }
	local list = {}
	if plan then
		for _, room in plan.rooms do
			if room.kind == key then
				table.insert(list, CFrame.new(corner + Vector3.new((room.x + room.wide / 2) * S.cfg.cell, 0, (room.z + room.deep / 2) * S.cfg.cell)))
			end
		end
	end
	return list
end
local function arrive(p: Player, state: Inside)
	state.done = true
	if S.money and S.cfg.prize > 0 then
		S.money:Earn(p, "Coins", S.cfg.prize)
	end
	S.Reached:Fire(p, os.clock() - state.since)
	if S.cfg.stay > 0 then
		task.delay(S.cfg.stay, function()
			if inside[p] == state then
				S:Home(p)
			end
		end)
	end
end
local function follow()
	while true do
		task.wait(0.2)
		if building or not plan then
			continue
		end
		for p, state in table.clone(inside) do
			local root = body(p)
			if not root then
				-- Whoever dies comes back outside and may go in again.
				out(p)
				continue
			end
			local at = (root.Position - corner) / S.cfg.cell
			local low = root.Position.Y - corner.Y
			local room = if low > -6 and low < S.cfg.height + 20 then S.rules.at(plan, at.X, at.Z) else nil
			if not room then
				if os.clock() - state.since > 1.5 then
					out(p)
				end
				continue
			end
			if room.id ~= state.room then
				state.room = room.id
				local first = not state.seen[room.id]
				if first then
					state.seen[room.id] = true
					state.count += 1
					local kind = kinds[room.kind]
					if kind.name ~= "" and S.notify then
						S.notify:Send(p, kind.name, "chapter")
					end
				end
				p:SetAttribute("Room", room.kind)
				p:SetAttribute("RoomNumber", room.depth)
				S.Entered:Fire(p, room, first)
				if room.id == plan.finish and not state.done then
					arrive(p, state)
				end
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/rooms"]
	S.models = ctx.systems["world/models"]
	S.zones = ctx.systems["world/triggers"]
	S.notify = ctx.systems["ui/notify"]
	S.money = ctx.systems["economy/currency"]
	S.vary = Random.new()
	local signal = ctx.shared["core/signal"]
	S.Built, S.Entered, S.Reached, S.Left = signal.new(), signal.new(), signal.new(), signal.new()
	for _, kind in cfg.kinds do
		kinds[kind.key] = kind
	end
	local problems = S.rules.problems(cfg)
	assert(#problems == 0, "world/rooms: " .. table.concat(problems, "; "))
	corner = Vector3.new(cfg.at[1], cfg.at[2], cfg.at[3])
	Players.PlayerRemoving:Connect(out)
end
function S:Start()
	if S.cfg.gate ~= "" then
		local map = workspace:WaitForChild("Map")
		local spot = map:FindFirstChild("Spot_" .. S.cfg.gate, true)
		assert(spot and spot:IsA("BasePart"), "world/rooms needs the spot " .. S.cfg.gate)
		gate = spot
		S.zones:Prompt(spot, S.cfg.gateText, function(p: Player)
			S:Enter(p)
		end, 9, 0).RequiresLineOfSight = false
	end
	S:Build()
	follow()
end
return S
