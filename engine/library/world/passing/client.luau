--!strict
-- Moves the land past a vehicle that stands still. The map of the game rests
-- while somebody travels, only on their own device.
local AssetService = game:GetService("AssetService")
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local S = {} :: any
type Piece = { model: Model, at: CFrame }
local pieces: { [number]: Piece } = {}
local hidden: { [Instance]: Instance } = {}
local wisps: { { part: BasePart, at: Vector3, quick: number } } = {}
-- Rain of a storm, seen through every window but never inside of the vehicle.
local rain: { { part: BasePart, at: Vector3, quick: number } } = {}
local bolts: { { part: BasePart, full: number } } = {}
local home: any = nil
local open: any = nil
local now = 0
local flash = 0
local folder: Folder
local puffs: { [string]: any } = {}
local far: any = nil
local since = 0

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
	reef = { "4d5052", "Slate" },
}
-- A light at the edge of a runway: plate, foot, glass and the ring that guards it.
local function lantern(model: Model, at: CFrame)
	local up = CFrame.Angles(0, 0, math.pi / 2)
	local function turned(name: string, y: number, high: number, wide: number, color: string)
		local part = block(model, name, Vector3.new(high, wide, wide), at * CFrame.new(0, y, 0) * up, Color3.fromHex(color), Enum.Material.Metal)
		part.Shape = Enum.PartType.Cylinder
	end
	turned("LampPlate", 0.08, 0.16, 1.7, "3a3d42")
	turned("LampFoot", 0.42, 0.55, 0.8, "e2a52e")
	local glass = block(model, "Lamp", Vector3.new(0.95, 0.95, 0.95), at * CFrame.new(0, 0.98, 0), Color3.fromHex("ffe9a8"), Enum.Material.Neon)
	glass.Shape = Enum.PartType.Ball
	turned("LampRing", 0.78, 0.14, 1.12, "3a3d42")
	turned("LampCap", 1.46, 0.12, 0.62, "e2a52e")
end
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
				lantern(model, CFrame.new(side * (half + 3), 0.2, -x))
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
	elseif s.kind == "reef" then
		-- Worn slabs, puddles between them and lamps somebody has put out by hand.
		local roll = S.rules.dice(math.floor(a) * 7 + 11)
		for x = a, b - 1, 34 do
			for _ = 1, 3 do
				put("Slab", x + roll() * 30, (roll() - 0.5) * s.width * 0.92, 12 + roll() * 22, 10 + roll() * 26, 0.06 + roll() * 0.06, if roll() < 0.5 then "565a5c" else "43474a", Enum.Material.Slate)
			end
			if roll() < 0.6 then
				local wide = 5 + roll() * 12
				local pool = block(model, "Puddle", Vector3.new(0.4, wide, wide * (0.6 + roll())), CFrame.new((roll() - 0.5) * s.width * 0.8, 0.02, -(x + roll() * 30)) * CFrame.Angles(0, 0, math.pi / 2), Color3.fromHex("6f8a8c"), Enum.Material.Glass)
				pool.Shape = Enum.PartType.Cylinder
			end
		end
		for x = math.ceil(a / 110) * 110, b - 1, 110 do
			for _, side in { -1, 1 } do
				lantern(model, CFrame.new(side * (half - 3), 0.2, -x))
			end
		end
	elseif s.kind == "river" then
		for _, side in { -1, 1 } do
			put("Bank", (a + b) / 2, side * (half + 5), b - a, 12, 0.1, "d8c58e", Enum.Material.Sand)
		end
	end
end
local function rest()
	-- Never more than a few milliseconds of a frame.
	if os.clock() - since > 0.004 then
		task.wait()
		since = os.clock()
	end
end
-- Turns points into a mesh and says where its middle lies. Nil where the
-- experience does not allow meshes at run time.
local function shaped(sheet: any): (any, Vector3)
	if S.plain or #sheet.faces == 0 then
		return nil, Vector3.zero
	end
	local lo: any, hi: any = Vector3.new(1e9, 1e9, 1e9), Vector3.new(-1e9, -1e9, -1e9)
	for i = 1, #sheet.at, 3 do
		local v = Vector3.new(sheet.at[i], sheet.at[i + 1], sheet.at[i + 2])
		lo, hi = lo:Min(v), hi:Max(v)
	end
	local center: Vector3 = (lo + hi) / 2
	local ok, answer = pcall(function()
		local shape = assert(AssetService:CreateEditableMesh(), "No memory for a mesh")
		local points, normals, colors = {}, {}, {}
		for i = 1, #sheet.at, 3 do
			table.insert(points, shape:AddVertex(Vector3.new(sheet.at[i], sheet.at[i + 1], sheet.at[i + 2]) - center))
			table.insert(normals, shape:AddNormal(Vector3.new(sheet.normal[i], sheet.normal[i + 1], sheet.normal[i + 2])))
			table.insert(colors, shape:AddColor(Color3.new(math.clamp(sheet.color[i], 0, 1), math.clamp(sheet.color[i + 1], 0, 1), math.clamp(sheet.color[i + 2], 0, 1)), 1))
			if i % 150 == 1 then
				rest()
			end
		end
		for i = 1, #sheet.faces, 3 do
			local a, b, c = sheet.faces[i], sheet.faces[i + 1], sheet.faces[i + 2]
			local face = shape:AddTriangle(points[a], points[b], points[c])
			shape:SetFaceNormals(face, { normals[a], normals[b], normals[c] })
			shape:SetFaceColors(face, { colors[a], colors[b], colors[c] })
			if i % 300 == 1 then
				rest()
			end
		end
		-- A fixed copy does not count against the small budget of the device.
		local content = (Content :: any).fromObject(shape)
		local solid, fixed = pcall(function()
			return (AssetService :: any):CreateDataModelContentAsync(content)
		end)
		local part = AssetService:CreateMeshPartAsync(if solid and fixed then fixed else content, { CollisionFidelity = Enum.CollisionFidelity.Box })
		if solid and fixed then
			shape:Destroy()
		end
		part.Color = Color3.new(1, 1, 1)
		return part
	end)
	if not ok then
		S.plain = true
		S.reason = tostring(answer)
		return nil, center
	end
	return answer :: MeshPart, center
end
-- Clouds are always the same ones and can be uploaded. Land follows the way of the
-- journey, no two are alike: without a key it is made on the device.
local function mould(key: string?, draw: () -> any): (any, Vector3)
	local function maker(): (any, any)
		local fresh, center = shaped(draw())
		return fresh, if fresh then { center.X, center.Y, center.Z } else nil
	end
	local part, at
	if key then
		part, at = S.baked:Mesh("passing/" .. key, maker)
	else
		part, at = maker()
	end
	if not part then
		return nil, Vector3.zero
	end
	part.Anchored = true
	-- Smooth, or land and clouds would show the grain of plastic.
	part.Material = Enum.Material.SmoothPlastic
	part.CanCollide, part.CanQuery, part.CanTouch = false, false, false
	part.CastShadow = false
	return part, Vector3.new(at[1], at[2], at[3])
end
local function round(model: Model, name: string, size: Vector3, at: CFrame, color: Color3, clear: number)
	local part = block(model, name, size, at, color, Enum.Material.SmoothPlastic)
	part.Transparency = clear
	local mesh = Instance.new("SpecialMesh")
	mesh.MeshType = Enum.MeshType.Sphere
	mesh.Parent = part
end
-- Where a thing of a piece belongs right now, the piece may have moved on.
local function join(piece: Piece, part: BasePart, at: CFrame)
	part.CFrame = (piece.model.PrimaryPart :: BasePart).CFrame * piece.at:Inverse() * at
	part.Parent = piece.model
end
function S:Puff(kind: number, storm: boolean?): any
	local key = (if storm then "storm/" else "puff/") .. kind
	if puffs[key] == nil then
		puffs[key] = false
		puffs[key] = mould(key, function()
			return S.rules.puff(kind, storm)
		end) or false
	end
	return puffs[key]
end
local function cloud(piece: Piece, thing: any, dark: boolean)
	local tone = if dark then Color3.fromRGB(92, 98, 118) else Color3.new(1, 1, 1)
	local at = CFrame.new(thing.side, thing.y, -thing.x) * CFrame.Angles(0, math.rad(thing.turn), 0)
	local master = S:Puff(thing.pick, dark)
	if master then
		local part = master:Clone()
		part.Name = "Cloud"
		part.Size = master.Size * 78 * thing.scale
		part.CastShadow = false
		join(piece, part, at)
		return
	end
	local model = container("Cloud")
	for i, spot in { { 0, 0, 0, 92, 26, 54 }, { -34, -5, 8, 58, 18, 42 }, { 38, -4, -6, 66, 20, 44 }, { 8, 12, 4, 46, 22, 34 } } do
		round(model, "Cloud", Vector3.new(spot[4], spot[5], spot[6]) * thing.scale, CFrame.new(spot[1] * thing.scale, spot[2] * thing.scale, spot[3] * thing.scale), tone, if i == 1 then 0.12 else 0.2)
	end
	model:PivotTo((piece.model.PrimaryPart :: BasePart).CFrame * piece.at:Inverse() * at)
	model.Parent = piece.model
end
-- Land without meshes: level ground, patches and round hills.
local function simple(piece: Piece, index: number, leg: any)
	local long: number = S.rules.long
	local start = index * long
	local color = Color3.fromHex(leg.ground)
	local wet = leg.relief == "islands" or leg.material == "Water"
	local material = if wet then Enum.Material.Glass else (Enum.Material :: any)[leg.material]
	local model = container("Plain")
	for i = -1, 1 do
		block(model, "Ground", Vector3.new(2000, 6, long + 2), CFrame.new(i * 2000, -3.4 - (index % 2) * 0.05, -(start + long / 2)), color, material)
	end
	local roll = S.rules.dice(index * 17 + 3)
	for i = 1, 7 do
		local shade = color:Lerp(if i % 2 == 0 then Color3.new(0, 0, 0) else Color3.new(1, 1, 1), 0.07 + roll() * 0.06)
		block(model, "Patch", Vector3.new(60 + roll() * 260, 0.3, 50 + roll() * 170), CFrame.new((roll() - 0.5) * 1500, -0.4, -(start + roll() * long)) * CFrame.Angles(0, roll() * 0.5, 0), shade, material)
	end
	for i = 1, 10 do
		local x, side = start + roll() * long, (if i % 2 == 0 then 1 else -1) * (260 + roll() * 1300)
		local high = S.rules.high(S.cfg.legs, open.land, open.distance, x, side)
		if high > 24 then
			round(model, "Hill", Vector3.new(high * 3.4, high * 2, high * 3.4), CFrame.new(side, -2, -x), color:Lerp(Color3.new(0, 0, 0), 0.12 + roll() * 0.12), 0)
		end
	end
	model:PivotTo((piece.model.PrimaryPart :: BasePart).CFrame * piece.at:Inverse())
	model.Parent = piece.model
end
local function make(index: number): Piece
	local long: number = S.rules.long
	local model = container("Land" .. index)
	-- Everything of a piece is drawn from its own beginning, so numbers stay small.
	local start = index * long
	local leg = S.cfg.legs[S.rules.leg(S.cfg.legs, start / open.distance * 100)]
	local wet = S.rules.sea(S.cfg.legs, index, open.distance)
	if wet or leg.material == "Water" then
		local color = Color3.fromHex(wet or leg.ground)
		for i = -1, 1 do
			block(model, "Sea", Vector3.new(2000, 2, long + 1), CFrame.new(i * 2000, -2.4 - (index % 2) * 0.05, -(start + long / 2)), color, Enum.Material.Glass)
		end
		local roll = S.rules.dice(index * 17 + 5)
		for _ = 1, 16 do
			local wide = 30 + roll() * 70
			block(model, "Wave", Vector3.new(wide, 0.3, 2 + roll() * 3), CFrame.new((roll() - 0.5) * 1300, -1.35, -(start + roll() * long)) * CFrame.Angles(0, roll() * 0.4 - 0.2, 0), color:Lerp(Color3.new(1, 1, 1), 0.3 + roll() * 0.25), Enum.Material.SmoothPlastic)
		end
	end
	for _, s in open.strips do
		local a, b = S.rules.part(s, index)
		if a and b then
			strip(model, s, a, b)
		end
	end
	model.Parent = folder
	local piece = { model = model, at = CFrame.new(0, 0, -start) }
	;(model.PrimaryPart :: BasePart).CFrame = piece.at
	local o = { legs = S.cfg.legs, strips = open.land, distance = open.distance, index = index, from = 0, to = 0, rest = rest }
	local shift = CFrame.new(0, 0, -start)
	-- Land, clouds and things come over many frames, so the flight stays smooth.
	task.spawn(function()
		local function gone(): boolean
			return not model.Parent or not open
		end
		local layers = {}
		-- No side of a part may be longer than 2048 studs.
		for _, side in { { -1000, 1000 }, { -3000, -1000 }, { 1000, 3000 } } do
			o.from, o.to = side[1], side[2]
			local part, center = mould(nil, function()
				return S.rules.land(o)
			end)
			if gone() then
				return
			elseif not part then
				simple(piece, index, leg)
				break
			end
			part.Name = "Land"
			part.Material = if leg.relief == "islands" or leg.material == "Water" then Enum.Material.Sand else (Enum.Material :: any)[leg.material]
			join(piece, part, shift * CFrame.new(center) * CFrame.new(0, -0.35, 0))
			table.insert(layers, side)
		end
		local low = if S.cfg.layer > 0 then S.cfg.layer else 0
		for _, side in if low > 0 then layers else {} do
			o.from, o.to = side[1], side[2]
			local part, center = mould(nil, function()
				return S.rules.layer(o)
			end)
			if gone() then
				return
			elseif part then
				part.Name = "Layer"
				join(piece, part, shift * CFrame.new(center) * CFrame.new(0, low, 0))
			end
		end
		for _, thing in S.rules.clouds(index, leg, low) do
			if thing.x > 1400 then
				cloud(piece, thing, leg.storm == true)
				if gone() then
					return
				end
			end
		end
		for i, thing in S.rules.things(index, leg, open.land) do
			if thing.x < 1300 and home then
				continue
			end
			if i % 3 == 0 then
				task.wait()
			end
			if gone() then
				return
			end
			local function high(side: number): number
				return S.rules.high(S.cfg.legs, open.land, open.distance, thing.x, side)
			end
			local name = leg.models[thing.pick]
			local side: number? = thing.side
			if table.find(leg.afloat or {}, name) then
				side = S.rules.afloat(high, thing.side)
			end
			if not side then
				continue
			end
			local made = S.models:Make(name, { plain = true, scale = thing.scale })
			for _, part in made:GetDescendants() do
				if part:IsA("BasePart") then
					part.CastShadow = false
				end
			end
			local y = math.max(-1.5, high(side))
			made:PivotTo((model.PrimaryPart :: BasePart).CFrame * piece.at:Inverse() * CFrame.new(side, y - 0.4, -thing.x) * CFrame.Angles(0, math.rad(thing.turn), 0))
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
	-- The air itself is mixed every frame, see `weather`.
	S.to = { color = color, haze = leg.haze, cover = leg.cover or 0, seconds = seconds }
	S.air = S.air or { color = color, haze = leg.haze, cover = leg.cover or 0 }
	TweenService:Create(Lighting, TweenInfo.new(seconds), { ClockTime = leg.clock }):Play()
end
-- Thick air near the ground, white inside of the clouds, clear and dark blue above.
local function weather(tall: number, dt: number)
	local to, now_ = S.to, S.air
	local k = math.clamp(dt * 3 / math.max(0.5, to.seconds), 0, 1)
	now_.color = now_.color:Lerp(to.color, k)
	now_.haze += (to.haze - now_.haze) * k
	now_.cover += (to.cover - now_.cover) * k
	local layer = S.cfg.layer
	local inside = S.rules.inside(tall, layer, now_.cover)
	local storm = S.cfg.legs[now].storm
	-- A thunderstorm towers far above the clouds, nobody flies out of it by climbing.
	S.gloom += ((if storm then 1 else 0) - S.gloom) * k
	local above = math.clamp((tall - layer - 40) / 260, 0, 1) * (if layer > 0 then 1 else 0) * (1 - S.gloom)
	local clean = now_.color:Lerp(Color3.fromRGB(150, 199, 240), above * 0.75):Lerp(Color3.new(0, 0, 0), S.gloom * 0.22)
	local mist = if storm and tall < layer then Color3.fromRGB(150, 156, 170) else Color3.fromRGB(236, 241, 247)
	local color = clean:Lerp(mist, inside)
	local a = air()
	a.Color = color
	a.Decay = color:Lerp(Color3.fromRGB(62, 96, 150), 0.35 * (1 - inside))
	local thick = math.max(now_.haze, 0.5 * S.gloom)
	a.Density = thick * (1 - 0.35 * above) + (0.93 - thick) * inside
	a.Haze = 1.2 * (1 - above * 0.6) + 6 * inside
	Lighting.OutdoorAmbient = color:Lerp(Color3.new(1, 1, 1), 0.4)
	S.inside = inside
	-- Under a thunderstorm the whole sky closes, not only the horizon.
	local lid: Clouds? = S.lid
	if S.gloom > 0.02 and not lid then
		local there = workspace.Terrain:FindFirstChildOfClass("Clouds")
		local new = there or Instance.new("Clouds")
		-- The clouds of the day come back after the storm.
		S.calm = if there then { cover = there.Cover, density = there.Density, color = there.Color } else nil
		new.Parent = workspace.Terrain
		S.lid, lid = new, new
	end
	if lid then
		lid.Cover = 0.4 + 0.58 * S.gloom
		lid.Density = math.max(0.9 * S.gloom, if S.calm then S.calm.density else 0)
		lid.Color = clean:Lerp(Color3.new(0, 0, 0), 0.45)
		if S.gloom <= 0.02 then
			local calm = S.calm
			if calm then
				lid.Cover, lid.Density, lid.Color = calm.cover, calm.density, calm.color
			else
				lid:Destroy()
			end
			S.lid = nil
		end
	end
end
function S:Leg(): any
	return S.cfg.legs[now]
end
-- A city beside the start comes along as well: its large houses only, moved in one
-- go, until it is far behind.
local function town(city: Instance, at: CFrame)
	local parts: { BasePart }, offsets: { CFrame } = {}, {}
	local holder = Instance.new("Folder")
	holder.Name = "Town"
	for _, node in city:GetDescendants() do
		if node:IsA("BasePart") and node.Transparency < 0.5 then
			local s = node.Size
			local large = s.X * s.Y * s.Z > 9000 or s.Y > 40
			if large and #parts < 900 then
				local copy = node:Clone() :: BasePart
				copy.CanCollide, copy.CanQuery, copy.CanTouch, copy.CastShadow = false, false, false, false
				copy.Parent = holder
				table.insert(parts, copy)
				table.insert(offsets, at:ToObjectSpace(node.CFrame) :: CFrame)
			end
		end
	end
	holder.Parent = folder
	S.town = { holder = holder, parts = parts, offsets = offsets }
end
local function leaveTown()
	if S.town then
		S.town.holder:Destroy()
		S.town = nil
	end
end
-- An area of the map that lies beside a place to come down on. It comes past with it.
-- True if it stands there only and not at the start.
local function stand(child: Instance, strips: { any }): boolean
	for _, s in strips do
		if s.area ~= child.Name or s.area == "" then
			continue
		end
		local floor = child:FindFirstChild("Floor")
		if not floor or not floor:IsA("BasePart") then
			return false
		end
		local model = container("Stand")
		child:Clone().Parent = model
		;(model.PrimaryPart :: BasePart).CFrame = CFrame.new(floor.Position + Vector3.new(0, floor.Size.Y / 2, 0))
		S.stands[child.Name] = S.rules.stand(s, math.max(floor.Size.X, floor.Size.Z) / 2)
		S.stands[child.Name].model = model
		-- Where a flight ends it often began as well, a place on the way lies only there.
		return s.visit == true
	end
	return false
end
function S:Open(o: any)
	if open then
		open.strips, open.distance = o.strips, o.distance
		for _, s in o.strips do
			local old = S.stands[s.area]
			if old then
				S.stands[s.area] = S.rules.stand(s, old.reach)
				S.stands[s.area].model = old.model
			end
		end
		open.land = S.rules.around(o.strips, S.place, S.stands)
		-- A strip may have moved, so the land ahead is drawn anew.
		for index, piece in pieces do
			piece.model:Destroy()
			pieces[index] = nil
		end
		return
	end
	open = o
	S.place, S.stands, open.land = nil, {}, o.strips
	local a = air()
	S.before = { clock = Lighting.ClockTime, ambient = Lighting.OutdoorAmbient, exposure = Lighting.ExposureCompensation, air = { Color = a.Color, Decay = a.Decay, Density = a.Density, Haze = a.Haze } }
	local map = workspace:WaitForChild("Map")
	-- Behind everything lies plain ground up to the haze.
	far = block(folder, "Far", Vector3.new(2000, 2, 2000), CFrame.identity, Color3.new(1, 1, 1), Enum.Material.SmoothPlastic)
	local stretch = Instance.new("SpecialMesh")
	stretch.MeshType = Enum.MeshType.Brick
	stretch.Scale = Vector3.new(9, 1, 9)
	stretch.Parent = far
	S.sky = Lighting:FindFirstChildOfClass("Sky")
	if not S.sky then
		S.sky = Instance.new("Sky")
		S.sky.Parent = Lighting
		S.lent = true
	end
	S.turned = S.sky.SkyboxOrientation
	S.air, S.gloom = nil, 0
	local model = container("Start")
	local rooms: { { number } } = {}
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
		if child.Name == "City" then
			town(child, o.at)
		elseif not stand(child, o.strips) and not child:IsA("BasePart") and child:FindFirstChild("Floor") then
			local copy = child:Clone()
			copy.Parent = model
			local floor = child:FindFirstChild("Floor")
			if floor and floor:IsA("BasePart") then
				local at = o.at:PointToObjectSpace(floor.Position)
				local reach = math.max(floor.Size.X, floor.Size.Z) / 2
				table.insert(rooms, { -at.Z, at.X, reach })
			end
		end
		hidden[child] = map
		child.Parent = nil
	end
	-- No hill may come up through the floors of the place it starts from.
	S.place = S.rules.place(rooms)
	open.land = S.rules.around(o.strips, S.place, S.stands)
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
	local stormy = false
	for _, leg in S.cfg.legs do
		stormy = stormy or leg.storm == true
	end
	for i = 1, if stormy then 110 else 0 do
		local roll = S.rules.dice(i * 57 + 5)
		local before = i % 3 > 0
		local x = if before then (roll() - 0.5) * 70 else (if roll() < 0.5 then -1 else 1) * (16 + roll() * 40)
		local part: BasePart = block(folder, "Rain", Vector3.new(0.07, 0.07, 3 + roll() * 5), CFrame.identity, Color3.fromRGB(196, 210, 224), Enum.Material.SmoothPlastic)
		part.Transparency = 1
		table.insert(rain, { part = part, at = Vector3.new(x, roll() * 60 - 24, if before then -34 - roll() * 90 else roll() * 150 - 110), quick = if before then 1 else 1.2 })
	end
end
-- A bolt far ahead: a bright core in a wide glow, with one arm.
local function bolt(at: CFrame, seed: number)
	local function roll(i: number): number
		return S.rules.dice(seed * 13 + i * 7)()
	end
	local function line(from: Vector3, to: Vector3, wide: number, salt: number)
		local last = from
		for i = 1, 6 do
			local bend = if i == 6 then 0 else (from - to).Magnitude * 0.16
			local next_ = from:Lerp(to, i / 6) + Vector3.new((roll(salt + i) - 0.5) * bend, 0, 0)
			for layer, share in { 1, 4 } do
				local part: BasePart = block(folder, "Bolt", Vector3.new(wide * share, wide * share, (next_ - last).Magnitude + wide), at * CFrame.lookAt((last + next_) / 2, next_), Color3.fromRGB(226, 236, 255), Enum.Material.Neon)
				local full = if layer == 1 then 0 else 0.78
				part.Transparency = full
				table.insert(bolts, { part = part, full = full })
			end
			last = next_
		end
	end
	local side = (if roll(1) < 0.5 then -1 else 1) * (90 + roll(2) * 240)
	local top, foot = Vector3.new(side, 260, -760), Vector3.new(side + (roll(3) - 0.5) * 160, -170, -760)
	line(top, foot, 4, 20)
	line(top:Lerp(foot, 0.4), top:Lerp(foot, 0.75) + Vector3.new(if side > 0 then -90 else 90, 0, 0), 2, 40)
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
	leaveTown()
	for _, one in S.stands do
		one.model:Destroy()
	end
	S.stands = {}
	if home then
		home.model:Destroy()
		home = nil
	end
	for _, w in wisps do
		w.part:Destroy()
	end
	table.clear(wisps)
	for _, w in rain do
		w.part:Destroy()
	end
	table.clear(rain)
	for _, b in bolts do
		b.part:Destroy()
	end
	table.clear(bolts)
	far:Destroy()
	if S.lent then
		S.sky:Destroy()
		S.lent = nil
	else
		S.sky.SkyboxOrientation = S.turned
	end
	for child, parent in hidden do
		child.Parent = parent
	end
	table.clear(hidden)
	if S.lid then
		S.lid:Destroy()
		S.lid = nil
	end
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
	local tall = S.rules.tall(p.y)
	-- The land falls away faster than the numbers say, so the nose shows more, too.
	local steep = math.deg(math.atan2(p.climb or 0, math.max(40, p.speed or 0)))
	local shown = math.deg(math.atan2((p.climb or 0) * S.rules.slope(p.y), math.max(40, p.speed or 0)))
	S.extra = (S.extra or 0) + (math.clamp((shown * 1.9 - steep) * 0.85, -8, 13) - (S.extra or 0)) * (1 - math.exp(-dt * 2.2))
	local own = CFrame.new(p.side, tall + o.high, -p.x)
		* CFrame.Angles(0, -math.rad(p.heading), 0)
		* CFrame.Angles(math.rad(p.pitch + S.extra), 0, 0)
		* CFrame.Angles(0, 0, -math.rad(p.roll))
	local world = middle * own:Inverse()
	S.world = world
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
	for _, one in S.stands do
		local close = math.abs(one.middle - p.x) < 2600
		one.model.Parent = if close then folder else nil
		if close then
			one.model:PivotTo(world * CFrame.new(one.side, 0, -one.middle))
		end
	end
	local city = S.town
	if city then
		if p.x > 7000 then
			leaveTown()
		else
			local frames: { CFrame } = {}
			for i, offset in city.offsets do
				frames[i] = world * offset
			end
			workspace:BulkMoveTo(city.parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
		end
	end
	local leg = S.rules.leg(S.cfg.legs, p.x / o.distance * 100)
	if leg ~= now then
		mood(S.cfg.legs[leg], if now == 0 then 0.5 else 7)
		now = leg
	end
	weather(tall, dt)
	-- The sky leans with the land, otherwise two horizons would cross each other.
	local rx, ry, rz = (world.Rotation * o.at.Rotation:Inverse()):ToEulerAnglesYXZ()
	S.sky.SkyboxOrientation = Vector3.new(math.deg(rx), math.deg(ry), math.deg(rz))
	far.CFrame = world * CFrame.new(0, -46, -p.x)
	local below = S.cfg.legs[now]
	far.Color = Color3.fromHex(below.ground):Lerp(S.air.color, 0.45)
	local quick = p.speed or 0
	for _, w in wisps do
		local z = w.at.Z + quick * w.quick * dt * 1.6
		w.at = Vector3.new(w.at.X, w.at.Y, if z > 200 then z - 400 else z)
		w.part.CFrame = middle * CFrame.new(w.at)
		w.part.Transparency = if quick > 60 and p.y > 30 then 0.72 - 0.35 * S.inside + math.abs(w.at.Z) / 450 else 1
	end
	local wet = math.clamp((S.gloom - 0.2) / 0.6, 0, 1)
	for i, w in rain do
		if wet <= 0 then
			w.part.Transparency = 1
			continue
		end
		-- It falls while the vehicle runs into it.
		local before = w.quick == 1
		local front, back = if before then -124 else -110, if before then -34 else 40
		local z, y = w.at.Z + (40 + quick * 0.5) * dt, w.at.Y - 70 * dt
		w.at = Vector3.new(w.at.X, if y < -24 then y + 60 else y, if z > back then z - (back - front) else z)
		w.part.CFrame = middle * CFrame.new(w.at) * CFrame.Angles(math.atan2(70, 40 + quick * 0.5), 0, 0)
		w.part.Transparency = 1 - (0.3 + 0.25 * (i % 3) / 2) * wet
	end
	for i = #bolts, 1, -1 do
		local b = bolts[i]
		b.part.Transparency += (1 - b.full) * dt / 0.45
		if b.part.Transparency >= 1 then
			b.part:Destroy()
			table.remove(bolts, i)
		end
	end
	if S.gloom > 0.02 and p.y > 5 then
		flash -= dt
		if S.cfg.legs[now].storm and flash < -4 - 5 * (math.sin(p.x) + 1) then
			flash = 0.22
			bolt(middle, math.floor(p.x))
			S.Struck:Fire()
		end
		Lighting.ExposureCompensation = S.before.exposure - 0.35 * S.gloom + (if flash > 0 then 1.4 * flash / 0.22 else 0)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/passing"]
	S.models = ctx.systems["world/models"]
	S.baked = ctx.systems["core/baked"]
	S.Struck = ctx.shared["core/signal"].new()
	S.gloom, S.stands = 0, {}
	folder = Instance.new("Folder")
	folder.Name = "Passing"
	folder.Parent = workspace
end
return S
