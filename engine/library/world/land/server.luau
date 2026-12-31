--!strict
local S = { rules = nil :: any, cfg = nil :: any, field = nil :: any, Ready = nil :: any, done = false }
local piece = 24

function S:Init(cfg: any, ctx: any)
	self.cfg, self.rules = cfg, ctx.shared["world/land"]
	self.Ready = ctx.shared["core/signal"].new()
	local map = workspace:FindFirstChild("Map")
	local kept = map and map:FindFirstChild("Land")
	if not kept then
		return
	end
	local function text(name: string): string
		return (kept:FindFirstChild(name) :: StringValue).Value
	end
	local function of(name: string): any
		return kept:GetAttribute(name)
	end
	self.field = self.rules.read(of("X"), of("Z"), of("Cell"), of("Columns"), of("Rows"), text("Heights"), text("Stuff"))
end

-- Height of the ground, nil without land.
function S:Height(x: number, z: number): number?
	return if self.field then self.rules.height(self.field, x, z) else nil
end

local function write(land: Terrain, block: any, materials: { Enum.Material })
	local stuff = table.create(block.nx)
	for i = 1, block.nx do
		local line = table.create(block.ny)
		for j = 1, block.ny do
			local row = table.create(block.nz)
			for k = 1, block.nz do
				row[k] = if block.solid[i][j][k] > 0 then materials[block.stuff[i][j][k] + 1] else Enum.Material.Air
			end
			line[j] = row
		end
		stuff[i] = line
	end
	local from = Vector3.new(block.x, block.y, block.z)
	local region = Region3.new(from, from + Vector3.new(block.nx, block.ny, block.nz) * 4)
	land:WriteVoxelChannels(region, 4, {
		SolidMaterial = stuff,
		SolidOccupancy = block.solid,
		LiquidOccupancy = block.liquid,
	})
end

function S:Start()
	local f: any = self.field
	if not f then
		self.done = true
		return
	end
	local kept = (workspace :: any).Map.Land :: Instance
	local land = workspace.Terrain
	local materials: { Enum.Material } = {}
	for _, m in self.rules.materials(kept:GetAttribute("Materials")) do
		local material = (Enum.Material :: any)[m.name]
		table.insert(materials, material)
		land:SetMaterialColor(material, Color3.fromRGB(m.r, m.g, m.b))
	end
	local waves = kept:GetAttribute("Waves") :: number
	land.WaterColor = kept:GetAttribute("Tint") :: Color3
	land.WaterTransparency, land.WaterReflectance = 0.55, 0.8
	land.WaterWaveSize, land.WaterWaveSpeed = waves * 0.6, 6 + waves * 18
	local water = kept:GetAttribute("Water") :: number
	-- What people stand on first grows first.
	local places: { { x: number, z: number, far: number } } = {}
	local long = piece * 4
	local x0: number, z0: number, cell: number = f.x, f.z, f.cell
	local columns: number, rows: number = f.columns, f.rows
	for x = x0, x0 + (columns - 1) * cell - 4, long do
		for z = z0, z0 + (rows - 1) * cell - 4, long do
			table.insert(places, { x = x, z = z, far = math.abs(x + long / 2) + math.abs(z + long / 2) })
		end
	end
	table.sort(places, function(a: { x: number, z: number, far: number }, b: { x: number, z: number, far: number })
		return a.far < b.far
	end)
	local since = os.clock()
	for _, p in places do
		local block = self.rules.block(f, p.x, p.z, piece, water)
		if block then
			write(land, block, materials)
		end
		if os.clock() - since > self.cfg.pause then
			task.wait()
			since = os.clock()
		end
	end
	self.done = true
	self.Ready:Fire()
end
return S
