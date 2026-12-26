--!strict
-- Lays one smooth surface over models made of parts. It is calculated on the
-- device, needs no upload and no download. Where Roblox does not allow meshes at
-- run time the parts simply stay visible.
local AssetService = game:GetService("AssetService")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
type Cover = { mesh: MeshPart, center: Vector3, size: Vector3, left: { [number]: boolean } }
local covers: { [string]: Cover | false } = {}
local queue: { Instance } = {}

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/skin"]
	S.models = ctx.shared["world/models"] :: any
	S.book = ctx.world and ctx.world.site and ctx.world.site.models or {}
	S.figures = ctx.systems["world/figures"]
end
function S:Mark(model: Model, name: string, options: any)
	local o = options or {}
	if o.plain then
		return
	end
	model:SetAttribute("Skin", name)
	model:SetAttribute("SkinCoat", o.coat)
	model:SetAttribute("SkinScale", o.scale or 1)
	table.insert(queue, model)
end
local function rest()
	-- Never more than a few milliseconds of a frame.
	if os.clock() - S.since > S.cfg.budget / 1000 then
		task.wait()
		S.since = os.clock()
	end
end
local function mesh(skin: any): (MeshPart, Vector3, Vector3)
	local first = Vector3.new(skin.at[1], skin.at[2], skin.at[3])
	local lo: any, hi: any = first, first
	for i = 1, #skin.at, 3 do
		local v = Vector3.new(skin.at[i], skin.at[i + 1], skin.at[i + 2])
		lo, hi = lo:Min(v), hi:Max(v)
	end
	local center = (lo + hi) / 2
	local shape = AssetService:CreateEditableMesh()
	assert(shape, "No memory for a mesh")
	local points, normals, colors = {}, {}, {}
	for i = 1, #skin.at, 3 do
		table.insert(points, shape:AddVertex(Vector3.new(skin.at[i], skin.at[i + 1], skin.at[i + 2]) - center))
		table.insert(normals, shape:AddNormal(Vector3.new(skin.normal[i], skin.normal[i + 1], skin.normal[i + 2])))
		table.insert(colors, shape:AddColor(Color3.new(skin.color[i], skin.color[i + 1], skin.color[i + 2]), 1))
		if i % 300 == 1 then
			rest()
		end
	end
	for i = 1, #skin.faces, 4 do
		local a, b, c, d = skin.faces[i], skin.faces[i + 1], skin.faces[i + 2], skin.faces[i + 3]
		for _, t in { { a, b, c }, { a, c, d } } do
			local face = shape:AddTriangle(points[t[1]], points[t[2]], points[t[3]])
			shape:SetFaceNormals(face, { normals[t[1]], normals[t[2]], normals[t[3]] })
			shape:SetFaceColors(face, { colors[t[1]], colors[t[2]], colors[t[3]] })
		end
		if i % 400 == 1 then
			rest()
		end
	end
	local part = AssetService:CreateMeshPartAsync((Content :: any).fromObject(shape), {
		CollisionFidelity = Enum.CollisionFidelity.Box,
	})
	return part, center, hi - lo
end
local function cover(name: string, coat: string?): Cover?
	local key = name .. "/" .. (coat or "")
	if covers[key] == nil then
		covers[key] = false
		local pieces: { any } = {}
		local material = "SmoothPlastic"
		local lines = S.book[name] or {}
		for _, line in lines do
			pieces[#pieces + 1] = S.models.parse(line)
		end
		local soft = S.rules.soft(pieces)
		for i, piece in pieces do
			if soft[i] and coat then
				local color, other = S.models.coat(piece, coat, i, #pieces)
				piece.color = if type(color) == "number" then Color3.fromHSV(color, 0.6, 1):ToHex() else color
				material = other
			elseif soft[i] and piece.material ~= "SmoothPlastic" then
				material = piece.material
			end
		end
		local skin = S.rules.melt(pieces, S.cfg.detail, rest, soft)
		if skin then
			local part, center, size = mesh(skin)
			part.Name = "Skin"
			part.Material = (Enum.Material :: any)[material]
			part.CanCollide = false
			part.CanTouch = false
			part.CanQuery = false
			part.Massless = true
			part.Anchored = true
			local left = {}
			for _, i in skin.left do
				left[i] = true
			end
			covers[key] = { mesh = part, center = center, size = size, left = left }
		end
	end
	return covers[key] or nil
end
-- A model built at run time holds its parts, a figure of the map is marked by an
-- invisible part among them.
local function dress(thing: Instance)
	local name = thing:GetAttribute("Skin")
	local lines = type(name) == "string" and S.book[name]
	if type(name) == "string" and thing:GetAttribute("Joined") then
		-- Walls, frames and leaves of doors: many parts, one mesh in their place.
		local house = thing.Parent
		if house and S.figures and S.figures:Has(name) then
			local old = {}
			for _, part in house:GetChildren() do
				if part:GetAttribute("Crafted") == name and part:GetAttribute("Of") == thing:GetAttribute("Joined") then
					old[#old + 1] = part
				end
			end
			S.figures:Dress(house, name, { key = thing, root = thing, old = old, scale = 1, fixed = not thing:GetAttribute("Moves") })
		end
		return
	end
	local model = if thing:IsA("Model") then thing else thing.Parent
	local root = if thing:IsA("Model") then thing:WaitForChild("Root", 5) else thing
	if not lines or not model or not root or not root:IsA("BasePart") then
		return
	end
	local own = if thing:IsA("Model") then "" else thing.Name:gsub("_Skin$", "_")
	local function piece(i: number): BasePart?
		local part = model:FindFirstChild(own .. "P" .. (if own == "" then i else i - 1))
		return if part and part:IsA("BasePart") then part else nil
	end
	-- Everything has to be there first, otherwise a part would stay out.
	local last = own .. "P" .. (if own == "" then #lines else #lines - 1)
	if model:FindFirstChild(own .. "Skinned") or not model:WaitForChild(last, 5) or not model.Parent then
		return
	end
	local coat = thing:GetAttribute("SkinCoat")
	local finish = if type(coat) == "string" then coat else nil
	if S.figures and S.figures:Has(name) then
		-- Somebody sculpted it, that beats every calculated skin.
		local old = {}
		local left = S.figures:Left(name)
		for i in lines do
			old[#old + 1] = if left[i] then nil else piece(i)
		end
		local size = thing:GetAttribute("SkinScale")
		S.figures:Dress(model, name, { key = thing, root = root, old = old, coat = finish, scale = if type(size) == "number" then size else 1, fixed = own ~= "" })
		return
	end
	local look = cover(name :: string, finish)
	if not look or not model.Parent then
		return
	end
	local scale = thing:GetAttribute("SkinScale")
	local k = if type(scale) == "number" then scale else 1
	local part = look.mesh:Clone()
	part.Name = own .. "Skinned"
	part.Size = look.size * k
	part.CFrame = root.CFrame * CFrame.new(look.center * k)
	local first = piece(1)
	if first and not first.Anchored then
		local weld = Instance.new("WeldConstraint")
		weld.Part0 = root
		weld.Part1 = part
		weld.Parent = part
		part.Anchored = false
	end
	part.Parent = model
	for i in lines do
		local old = piece(i)
		if old and not look.left[i] then
			old.LocalTransparencyModifier = 1
			old:SetAttribute("Covered", true)
			old.CastShadow = false
		end
	end
end
-- How many models still wait for their surface.
function S:Waiting(): number
	return #queue + (if S.busy then 1 else 0)
end
function S:Start()
	for _, model in CollectionService:GetTagged("Skin") do
		table.insert(queue, model)
	end
	CollectionService:GetInstanceAddedSignal("Skin"):Connect(function(model)
		table.insert(queue, model)
	end)
	while true do
		-- What stands near is made first.
		local camera = workspace.CurrentCamera
		local eye = if camera then camera.CFrame.Position else Vector3.zero
		local first, least = 1, math.huge
		for i, thing in queue do
			local at = if thing:IsA("Model") then thing:GetPivot().Position elseif thing:IsA("BasePart") then thing.Position else eye
			local far = (at - eye).Magnitude
			if far < least then
				first, least = i, far
			end
		end
		local model = table.remove(queue, first)
		if model then
			S.since = os.clock()
			S.busy = true
			local ok, why = pcall(dress, model)
			S.busy = false
			if not ok then
				-- Not allowed in this experience or on this device: parts stay.
				S.reason = tostring(why)
				S.failed = (S.failed or 0) + 1
				if S.failed >= 3 then
					return
				end
			end
		else
			task.wait(0.3)
		end
	end
end
return S
