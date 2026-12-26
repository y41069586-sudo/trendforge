--!strict
-- Moves the land past a vehicle that stands still. The map of the game rests
-- while somebody travels, only on their own device.
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local S = {} :: any
type Piece = { model: Model, at: CFrame }
local pieces: { [number]: Piece } = {}
local hidden: { [Instance]: Instance } = {}
local wisps: { { part: BasePart, at: Vector3, quick: number } } = {}
local home: any = nil
local open: any = nil
local now = 0
local flash = 0
local folder: Folder

local function block(parent: Instance, name: string, size: Vector3, at: CFrame, color: Color3, material: Enum.Material): Part
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
	part.CastShadow = false
	part.Size = size
	part.CFrame = at
	part.Color = color
	part.Material = material
	part.TopSurface, part.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	part.Parent = parent
	return part
end
local function container(name: string): (Model, Part)
	local model = Instance.new("Model")
	model.Name = name
	local root = block(model, "Root", Vector3.new(1, 1, 1), CFrame.identity, Color3.new(1, 1, 1), Enum.Material.SmoothPlastic)
	root.Transparency = 1
	model.PrimaryPart = root
	return model, root
end
local tones: { [string]: { string } } = {
	runway = { "4b4f55", "Asphalt" },
	road = { "5a5b5e", "Asphalt" },
	field = { "b7a45a", "Grass" },
	river = { "3f8fa8", "Glass" },
}
-- Colours, lines and lamps of a place to come down on. `a` and `b` along the way.
local function strip(model: Model, s: any, a: number, b: number)
	local tone = tones[s.kind] or tones.runway
	local function put(name: string, x: number, side: number, long: number, wide: number, y: number, color: string, material: Enum.Material?)
		block(model, name, Vector3.new(wide, 0.4, long), CFrame.new(side, y, -x), Color3.fromHex(color), material or Enum.Material.SmoothPlastic)
	end
	put("Strip", (a + b) / 2, 0, b - a, s.width, 0, tone[1], (Enum.Material :: any)[tone[2]])
	local half = s.width / 2
	if s.kind == "runway" or s.kind == "road" then
		for x = math.ceil(a / 60) * 60, b - 1, 60 do
			put("Dash", x + 15, 0, 30, 1.6, 0.12, "f2efe4")
		end
		for _, side in { -1, 1 } do
			put("Edge", (a + b) / 2, side * (half - 2), b - a, 1, 0.12, if s.kind == "road" then "e8b04a" else "f2efe4")
		end
	end
	if s.kind == "runway" then
		for x = math.ceil(a / 90) * 90, b - 1, 90 do
			for _, side in { -1, 1 } do
				local lamp = block(model, "Lamp", Vector3.new(1.6, 1.4, 1.6), CFrame.new(side * (half + 3), 0.7, -x), Color3.fromHex("ffe9a8"), Enum.Material.Neon)
				lamp.CastShadow = false
			end
		end
		-- Stripes that show where it begins.
		if s.at >= a and s.at < b then
			for i = -3, 3 do
				if i ~= 0 then
					put("Threshold", s.at + 36, i * s.width / 8.5, 46, s.width / 16, 0.14, "f2efe4")
				end
			end
			for _, side in { -1, 1 } do
				put("Aim", s.at + 260, side * s.width / 5, 60, s.width / 9, 0.14, "f2efe4")
			end
		end
	elseif s.kind == "field" then
		for i = -4, 4 do
			put("Furrow", (a + b) / 2, i * s.width / 9.5, b - a, s.width / 26, 0.1, if i % 2 == 0 then "a5924c" else "c6b56c", Enum.Material.Grass)
		end
	elseif s.kind == "river" then
		for _, side in { -1, 1 } do
			put("Bank", (a + b) / 2, side * (half + 5), b - a, 12, 0.1, "d8c58e", Enum.Material.Sand)
		end
	end
end
local function cloud(model: Model, thing: any)
	local base = CFrame.new(thing.side, thing.y, -thing.x) * CFrame.Angles(0, math.rad(thing.turn), 0)
	for i, spot in { { 0, 0, 0, 92, 26, 54 }, { -34, -5, 8, 58, 18, 42 }, { 38, -4, -6, 66, 20, 44 }, { 8, 12, 4, 46, 22, 34 } } do
		local part = block(model, "Cloud", Vector3.new(spot[4], spot[5], spot[6]) * thing.scale, base * CFrame.new(spot[1] * thing.scale, spot[2] * thing.scale, spot[3] * thing.scale), Color3.new(1, 1, 1), Enum.Material.SmoothPlastic)
		part.Transparency = if i == 1 then 0.12 else 0.2
		local mesh = Instance.new("SpecialMesh")
		mesh.MeshType = Enum.MeshType.Sphere
		mesh.Parent = part
	end
end
local function make(index: number): Piece
	local long: number = S.rules.long
	local model = container("Land" .. index)
	-- Everything of a piece is drawn from its own beginning, so numbers stay small.
	local start = index * long
	local leg = S.cfg.legs[S.rules.leg(S.cfg.legs, start / open.distance * 100)]
	local ground = Color3.fromHex(leg.ground)
	local water = leg.material == "Water"
	local material = if water then Enum.Material.Glass else (Enum.Material :: any)[leg.material]
	block(model, "Ground", Vector3.new(5200, 6, long + 2), CFrame.new(0, -3.3 - (index % 2) * 0.05, -(start + long / 2)), ground, material)
	if not water then
		-- Large patches in close tones show how fast the ground runs by.
		local roll = S.rules.dice(index * 17 + 3)
		for i = 1, 7 do
			local wide, deep = 60 + roll() * 260, 50 + roll() * 170
			local shade = ground:Lerp(if i % 2 == 0 then Color3.new(0, 0, 0) else Color3.new(1, 1, 1), 0.07 + roll() * 0.06)
			local side = (roll() - 0.5) * 1500
			block(model, "Patch", Vector3.new(wide, 0.3, deep), CFrame.new(side, -0.3, -(start + roll() * long)) * CFrame.Angles(0, roll() * 0.5, 0), shade, material)
		end
	else
		local roll = S.rules.dice(index * 17 + 5)
		for _ = 1, 9 do
			block(model, "Wave", Vector3.new(40 + roll() * 70, 0.3, 3 + roll() * 3), CFrame.new((roll() - 0.5) * 1100, -0.2, -(start + roll() * long)), ground:Lerp(Color3.new(1, 1, 1), 0.28), Enum.Material.SmoothPlastic)
		end
	end
	for _, s in open.strips do
		local a, b = S.rules.part(s, index)
		if a and b then
			strip(model, s, a, b)
		end
	end
	for _, thing in S.rules.clouds(index, leg) do
		if thing.x > 1400 then
			cloud(model, thing)
		end
	end
	model.Parent = folder
	local piece = { model = model, at = CFrame.new(0, 0, -start) }
	;(model.PrimaryPart :: BasePart).CFrame = piece.at
	-- Things stand up a few per frame, so the flight stays smooth.
	task.spawn(function()
		for i, thing in S.rules.things(index, leg, open.strips) do
			if thing.x < 1300 and home then
				continue
			end
			if i % 3 == 0 then
				task.wait()
			end
			if not model.Parent then
				return
			end
			local made = S.models:Make(leg.models[thing.pick], { plain = true, scale = thing.scale })
			for _, part in made:GetDescendants() do
				if part:IsA("BasePart") then
					part.CastShadow = false
				end
			end
			local root = model.PrimaryPart :: BasePart
			made:PivotTo(root.CFrame * piece.at:Inverse() * CFrame.new(thing.side, -0.2, -thing.x) * CFrame.Angles(0, math.rad(thing.turn), 0))
			made.Parent = model
		end
	end)
	return piece
end
local function air(): Atmosphere
	local a = Lighting:FindFirstChildOfClass("Atmosphere")
	if not a then
		a = Instance.new("Atmosphere")
		a.Parent = Lighting
	end
	return a :: Atmosphere
end
local function mood(leg: any, seconds: number)
	local color = Color3.fromHex(leg.sky)
	local info = TweenInfo.new(seconds)
	TweenService:Create(air(), info, { Color = color, Decay = color:Lerp(Color3.new(0, 0, 0), 0.3), Density = leg.haze, Haze = 1.2 }):Play()
	TweenService:Create(Lighting, info, { ClockTime = leg.clock, OutdoorAmbient = color:Lerp(Color3.new(1, 1, 1), 0.4) }):Play()
end
function S:Leg(): any
	return S.cfg.legs[now]
end
function S:Open(o: any)
	if open then
		open.strips, open.distance = o.strips, o.distance
		-- A strip may have moved, so the land ahead is drawn anew.
		for index, piece in pieces do
			piece.model:Destroy()
			pieces[index] = nil
		end
		return
	end
	open = o
	local a = air()
	S.before = { clock = Lighting.ClockTime, ambient = Lighting.OutdoorAmbient, exposure = Lighting.ExposureCompensation, air = { Color = a.Color, Decay = a.Decay, Density = a.Density, Haze = a.Haze } }
	local map = workspace:WaitForChild("Map")
	local model = container("Start")
	for _, child in map:GetChildren() do
		if table.find(o.keep, child.Name) then
			-- What the vehicle stood on stays behind.
			local apron = child:FindFirstChild("Apron")
			if apron then
				hidden[apron] = child
				apron.Parent = nil
			end
			continue
		end
		if not child:IsA("BasePart") and child:FindFirstChild("Floor") then
			local copy = child:Clone()
			copy.Parent = model
		end
		hidden[child] = map
		child.Parent = nil
	end
	;(model.PrimaryPart :: BasePart).CFrame = o.at
	model.Parent = folder
	home = { model = model, at = CFrame.identity }
	for i = 1, 14 do
		local roll = S.rules.dice(i * 91)
		local side = (if i % 2 == 0 then 1 else -1) * (20 + roll() * 46)
		local part = block(folder, "Wisp", Vector3.new(0.35, 0.35, 16 + roll() * 16), CFrame.identity, Color3.new(1, 1, 1), Enum.Material.SmoothPlastic)
		part.Transparency = 1
		table.insert(wisps, { part = part, at = Vector3.new(side, roll() * 46 - 14, roll() * 400 - 200), quick = 0.8 + roll() * 0.5 })
	end
end
function S:Close()
	if not open then
		return
	end
	open = nil
	now = 0
	for index, piece in pieces do
		piece.model:Destroy()
		pieces[index] = nil
	end
	if home then
		home.model:Destroy()
		home = nil
	end
	for _, w in wisps do
		w.part:Destroy()
	end
	table.clear(wisps)
	for child, parent in hidden do
		child.Parent = parent
	end
	table.clear(hidden)
	local b = S.before
	TweenService:Create(air(), TweenInfo.new(0.4), b.air):Play()
	Lighting.ClockTime, Lighting.OutdoorAmbient, Lighting.ExposureCompensation = b.clock, b.ambient, b.exposure
end
function S:Draw(p: any, dt: number)
	local o = open
	if not o then
		return
	end
	local middle: CFrame = o.at * CFrame.new(0, o.high, 0)
	local own = CFrame.new(p.side, p.y + o.high, -p.x)
		* CFrame.Angles(0, -math.rad(p.heading), 0)
		* CFrame.Angles(math.rad(p.pitch), 0, 0)
		* CFrame.Angles(0, 0, -math.rad(p.roll))
	local world = middle * own:Inverse()
	local from, to = S.rules.near(p.x, S.cfg.thin)
	for index, piece in pieces do
		if index < from or index > to then
			piece.model:Destroy()
			pieces[index] = nil
		end
	end
	local built = 0
	for index = from, to do
		if not pieces[index] and built < 2 then
			built += if pieces[from] then 1 else 0
			pieces[index] = make(index)
		end
	end
	for _, piece in pieces do
		piece.model:PivotTo(world * piece.at)
	end
	if home then
		if p.x > 2200 then
			home.model:Destroy()
			home = nil
		else
			home.model:PivotTo(world)
		end
	end
	local leg = S.rules.leg(S.cfg.legs, p.x / o.distance * 100)
	if leg ~= now then
		mood(S.cfg.legs[leg], if now == 0 then 0.5 else 7)
		now = leg
	end
	local quick = p.speed or 0
	for _, w in wisps do
		local z = w.at.Z + quick * w.quick * dt * 1.6
		w.at = Vector3.new(w.at.X, w.at.Y, if z > 200 then z - 400 else z)
		w.part.CFrame = middle * CFrame.new(w.at)
		w.part.Transparency = if quick > 60 and p.y > 30 then 0.55 + math.abs(w.at.Z) / 450 else 1
	end
	if S.cfg.legs[now].storm and p.y > 5 then
		flash -= dt
		if flash < -4 - 5 * (math.sin(p.x) + 1) then
			flash = 0.22
			S.Struck:Fire()
		end
		Lighting.ExposureCompensation = S.before.exposure + (if flash > 0 then 1.4 * flash / 0.22 else 0)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/passing"]
	S.models = ctx.systems["world/models"]
	S.Struck = ctx.shared["core/signal"].new()
	folder = Instance.new("Folder")
	folder.Name = "Passing"
	folder.Parent = workspace
end
return S
