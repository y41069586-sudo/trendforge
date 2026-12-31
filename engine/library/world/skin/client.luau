--!strict
-- Lays one smooth surface over models made of parts. It is calculated on the
-- device, needs no upload and no download. Where Roblox does not allow meshes at
-- run time the parts simply stay visible.
local AssetService = game:GetService("AssetService")
local CollectionService = game:GetService("CollectionService")
local RunService = game:GetService("RunService")
local S = {} :: any
type Cover = { mesh: MeshPart, center: Vector3, size: Vector3, left: { [number]: boolean } }
local covers: { [string]: Cover | false } = {}
local queue: { { thing: Instance, reach: number } } = {}
-- Surfaces over things that move: levers, wheels, flaps, a fin that tears off. They
-- go wherever the parts below them go, and out of sight together with them.
type Follower = { lead: BasePart, thing: BasePart, off: CFrame, last: CFrame, clear: boolean, parts: { BasePart }, move: (CFrame) -> () }
local followers: { Follower } = {}
S.followers = followers
local function follow(lead: BasePart, thing: BasePart, parts: { BasePart }, move: (CFrame) -> ())
	table.insert(followers, { lead = lead, thing = thing, off = lead.CFrame:ToObjectSpace(thing.CFrame), last = lead.CFrame, clear = false, parts = parts, move = move })
end
function S:Trail()
	for i = #followers, 1, -1 do
		local f = followers[i]
		if not f.lead.Parent or not f.thing.Parent then
			table.remove(followers, i)
			continue
		end
		if f.lead.CFrame ~= f.last then
			f.last = f.lead.CFrame
			f.thing.CFrame = f.last * f.off
			f.move(f.thing.CFrame)
		end
		local clear = f.lead.Transparency >= 1
		if clear ~= f.clear then
			f.clear = clear
			for _, part in f.parts do
				part.LocalTransparencyModifier = if clear then 1 else 0
			end
		end
	end
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/skin"]
	S.models = ctx.shared["world/models"] :: any
	S.book = ctx.models or (ctx.world and ctx.world.site and ctx.world.site.models) or {}
	S.figures = ctx.systems["world/figures"]
	S.baked = ctx.systems["core/baked"]
end
local spans: { [string]: number } = {}
local function line(thing: Instance)
	local name = thing:GetAttribute("Skin")
	local lines = if type(name) == "string" then S.book[name] else nil
	local scale = thing:GetAttribute("SkinScale")
	if lines and not spans[name :: string] then
		spans[name :: string] = S.models.span(lines)
	end
	-- Walls and frames have no lines of their own. They look right without a
	-- surface too, a person or an animal does not: figures go first.
	local reach = if not lines then 4 elseif S.figures and S.figures:Has(name) then spans[name :: string] * 2 else spans[name :: string] / 2
	table.insert(queue, { thing = thing, reach = reach * (if type(scale) == "number" then scale else 1) })
end
function S:Mark(model: Model, name: string, options: any)
	local o = options or {}
	if o.plain then
		return
	end
	model:SetAttribute("Skin", name)
	model:SetAttribute("SkinCoat", o.coat)
	model:SetAttribute("SkinScale", o.scale or 1)
	line(model)
end
local function rest()
	-- Never more than a few milliseconds of a frame.
	if os.clock() - S.since > (if S.figures then S.figures:Share() else S.cfg.budget / 1000) then
		task.wait()
		S.since = os.clock()
	end
end
local function mesh(skin: any): (MeshPart, Vector3)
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
	part.Color = Color3.new(1, 1, 1)
	return part, center
end
local function cover(name: string, coat: string?): Cover?
	local key = name .. "/" .. (coat or "")
	if covers[key] == nil then
		covers[key] = false
		local part, more = S.baked:Mesh("skin/" .. key, function(): (MeshPart?, any)
			local pieces: { any } = {}
			local material = "SmoothPlastic"
			local lines = S.book[name] or {}
			for _, text in lines do
				pieces[#pieces + 1] = S.models.parse(text)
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
			if not skin then
				return nil, nil
			end
			local made, center = mesh(skin)
			return made, { center = { center.X, center.Y, center.Z }, left = skin.left, material = material }
		end)
		if part then
			part.Name = "Skin"
			part.Material = (Enum.Material :: any)[more.material]
			part.CanCollide = false
			part.CanTouch = false
			part.CanQuery = false
			part.Massless = true
			part.Anchored = true
			local left = {}
			for _, i in more.left do
				left[i] = true
			end
			covers[key] = { mesh = part, center = Vector3.new(more.center[1], more.center[2], more.center[3]), size = part.Size, left = left }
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
	-- A thing of the map moves as a whole, or only its parts say how it looks: a door
	-- swings out of a frame that stays.
	local lead: BasePart? = nil
	if own ~= "" then
		local moving, all = 0, 0
		for i in lines do
			local part = piece(i)
			if part then
				all += 1
				moving += if part:GetAttribute("Moves") then 1 else 0
			end
		end
		if moving > 0 and moving < all then
			return
		end
		lead = if moving > 0 then piece(1) else nil
	end
	local finish = if type(coat) == "string" then coat else nil
	if S.figures and S.figures:Has(name) then
		-- Somebody sculpted it, that beats every calculated skin.
		local old = {}
		local left = S.figures:Left(name)
		for i in lines do
			old[#old + 1] = if left[i] then nil else piece(i)
		end
		local drawn = {}
		for i, l in if own == "" then lines else {} do
			local part = piece(i)
			if part and not left[i] then
				drawn[part] = S.models.rest(l)
			end
		end
		local size = thing:GetAttribute("SkinScale")
		local rig = S.figures:Dress(model, name, { key = thing, root = root, old = old, coat = finish, scale = if type(size) == "number" then size else 1, fixed = own ~= "", rest = drawn })
		if rig and lead then
			follow(lead, root, rig.parts, function()
				S.figures:Draw(rig, rig.pose)
			end)
		end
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
	if lead then
		follow(lead, root, { part }, function(at)
			part.CFrame = at * CFrame.new(look.center * k)
		end)
	end
	for i in lines do
		local old = piece(i)
		if old and not look.left[i] then
			old.LocalTransparencyModifier = 1
			old:SetAttribute("Covered", true)
			old.CastShadow = false
			(S.figures :: any).keep(old)
		end
	end
end
-- How many models still wait for their surface.
function S:Waiting(): number
	return #queue + (if S.busy then 1 else 0)
end
function S:Start()
	for _, model in CollectionService:GetTagged("Skin") do
		line(model)
	end
	CollectionService:GetInstanceAddedSignal("Skin"):Connect(line)
	RunService.PreRender:Connect(function()
		S:Trail()
	end)
	while true do
		-- What fills most of the picture is made first.
		local camera = workspace.CurrentCamera
		local eye = if camera then camera.CFrame.Position else Vector3.zero
		local first, least = 1, math.huge
		for i, row in queue do
			local thing = row.thing
			local at = if thing:IsA("Model") then thing:GetPivot().Position elseif thing:IsA("BasePart") then thing.Position else eye
			local turn = S.rules.turn((at - eye).Magnitude, row.reach)
			if turn < least then
				first, least = i, turn
			end
		end
		local next_ = table.remove(queue, first)
		local model = next_ and next_.thing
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
