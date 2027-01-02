--!strict
local AssetService = game:GetService("AssetService")
local S = {} :: any
type Thing = { part: BasePart, faces: { string }, on: { Texture }? }
local things: { [BasePart]: Thing } = {}
local count = 0

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/studs"]
	S.baked = ctx.systems["core/baked"]
	S.tiles = {}
end
local function picture(size: number, pixels: buffer): any
	local image = AssetService:CreateEditableImage({ Size = Vector2.new(size, size) })
	assert(image, "No memory for a picture")
	image:WritePixelsBuffer(Vector2.zero, Vector2.new(size, size), pixels)
	return (Content :: any).fromObject(image)
end
-- Blocks with a relief carry it from every distance, there are few of them.
local reliefs: { [BasePart]: boolean } = {}
local function carve(part: BasePart)
	local name = part:GetAttribute("Relief")
	local how = type(name) == "string" and S.rules.reliefs[name]
	local tile = how and S.tiles[name]
	if not tile or reliefs[part] then
		return
	end
	reliefs[part] = true
	if tile == "none" then
		-- The nearest thing Roblox draws itself. What has none keeps its material.
		local plain = S.rules.plain(name)
		if plain then
			part.Material = (Enum.Material :: any)[plain]
		end
		return
	end
	part.Destroying:Once(function()
		reliefs[part] = nil
	end)
	for _, face in S.rules.faces("Block", part.Size.X, part.Size.Y, part.Size.Z, how.wide / how.cells) do
		if how.upright and face == "Top" then
			continue
		end
		local texture = Instance.new("Texture")
		texture.Name = "Relief"
		texture.Face = (Enum.NormalId :: any)[face]
		texture.StudsPerTileU, texture.StudsPerTileV = how.wide, how.wide
		texture.ColorMapContent = tile
		texture.Transparency = part.Transparency
		texture.Parent = part
	end
end
-- Drawn only when something in the game wants it, a few rows a frame.
local function draw(name: any)
	if type(name) ~= "string" or S.tiles[name] ~= nil or not S.rules.reliefs[name] then
		return
	end
	S.tiles[name] = false
	task.spawn(function()
		local since = os.clock()
		local ok, made = pcall(function()
			return S.baked:Image("relief/" .. name, function()
				return picture(S.rules.reliefs[name].size, S.rules.relief(name, function()
					if os.clock() - since > 0.004 then
						task.wait()
						since = os.clock()
					end
				end))
			end)
		end)
		if not ok then
			-- Not allowed here: small ceramic tiles come closest.
			S.reason = tostring(made)
			S.tiles[name] = "none"
		else
			S.tiles[name] = made
		end
		for _, node in workspace:GetDescendants() do
			if node:IsA("BasePart") and node:GetAttribute("Relief") == name then
				carve(node)
			end
		end
	end)
end
local function add(node: Instance)
	if node:IsA("BasePart") and node:GetAttribute("Relief") then
		carve(node)
		return
	end
	if not S.tile then
		return
	end
	if not (node:IsA("Part") or node:IsA("WedgePart")) or things[node] or node.Material ~= Enum.Material.Plastic then
		return
	end
	local shape = if node:IsA("WedgePart") then "Wedge" else (node :: Part).Shape.Name
	local faces: { string } = S.rules.faces(shape, node.Size.X, node.Size.Y, node.Size.Z, S.cfg.width)
	if #faces > 0 then
		things[node] = { part = node :: BasePart, faces = faces, on = nil }
	end
end
local function off(t: Thing)
	for _, texture in t.on or {} do
		texture:Destroy()
		count -= 1
	end
	t.on = nil
end
local function on(t: Thing)
	local made = {}
	for _, face in t.faces do
		local texture = Instance.new("Texture")
		texture.Name = "Studs"
		texture.Face = (Enum.NormalId :: any)[face]
		texture.StudsPerTileU = S.cfg.width
		texture.StudsPerTileV = S.cfg.width
		texture.ColorMapContent = S.tile
		texture.Transparency = t.part.Transparency
		texture.Parent = t.part
		table.insert(made, texture)
		count += 1
	end
	t.on = made
end
-- Distance to the block itself, so a long floor under the player counts as near.
local function away(part: BasePart, eye: Vector3): number
	local p = part.CFrame:PointToObjectSpace(eye)
	local half = part.Size / 2
	return Vector3.new(
		math.max(0, math.abs(p.X) - half.X),
		math.max(0, math.abs(p.Y) - half.Y),
		math.max(0, math.abs(p.Z) - half.Z)
	).Magnitude
end
function S:Refresh(eye: Vector3)
	local near: { { t: Thing, far: number } } = {}
	local since = os.clock()
	local function rest()
		-- Never more than a few milliseconds of a frame.
		if os.clock() - since > 0.002 then
			task.wait()
			since = os.clock()
		end
	end
	for part, t in things do
		if not part.Parent then
			off(t)
			things[part] = nil
			continue
		end
		local far = away(part, eye)
		if far > S.cfg.reach * (if t.on then 1.15 else 1) then
			off(t)
		else
			table.insert(near, { t = t, far = far })
		end
		rest()
	end
	table.sort(near, function(a: { far: number }, b: { far: number })
		return a.far < b.far
	end)
	-- The nearest faces win. Those beyond the limit give theirs back first.
	local sum = 0
	local keep = #near
	for i, n in near do
		sum += #n.t.faces
		if sum > S.cfg.most then
			keep = i - 1
			break
		end
	end
	for i = keep + 1, #near do
		off(near[i].t)
		rest()
	end
	for i = 1, keep do
		if not near[i].t.on and near[i].t.part.Parent then
			on(near[i].t)
			rest()
		end
	end
end
function S:Count(): number
	return count
end
function S:Start()
	local ok, why = pcall(function()
		if not S.cfg.blocks then
			return
		end
		S.tile = S.baked:Image(`studs/{S.cfg.strength}`, function()
			return picture(64, S.rules.tile(64, S.cfg.strength))
		end)
	end)
	if not ok then
		-- Not allowed in this experience or on this device: the blocks stay plain.
		S.reason = tostring(why)
	end
	local function meet(node: Instance)
		if node:IsA("BasePart") then
			draw(node:GetAttribute("Relief"))
		end
		add(node)
	end
	workspace.DescendantAdded:Connect(meet)
	for _, node in workspace:GetDescendants() do
		meet(node)
	end
	if not S.tile then
		return
	end
	while true do
		local camera = workspace.CurrentCamera
		if camera then
			S:Refresh(camera.CFrame.Position)
		end
		task.wait(0.5)
	end
end
return S
