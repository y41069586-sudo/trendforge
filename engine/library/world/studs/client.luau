--!strict
local AssetService = game:GetService("AssetService")
local S = {} :: any
type Thing = { part: BasePart, faces: { string }, on: { Texture }? }
local things: { [BasePart]: Thing } = {}
local count = 0

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/studs"]
end
local function add(node: Instance)
	if not (node:IsA("Part") or node:IsA("WedgePart")) or things[node] or node.Material ~= Enum.Material.Plastic then
		return
	end
	local shape = if node:IsA("WedgePart") then "Wedge" else (node :: Part).Shape.Name
	local faces = S.rules.faces(shape, node.Size.X, node.Size.Y, node.Size.Z, S.cfg.width)
	if #faces > 0 then
		things[node] = { part = node, faces = faces }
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
		local size = 64
		local image = AssetService:CreateEditableImage({ Size = Vector2.new(size, size) })
		assert(image, "No memory for a picture")
		image:WritePixelsBuffer(Vector2.zero, Vector2.new(size, size), S.rules.tile(size, S.cfg.strength))
		S.tile = (Content :: any).fromObject(image)
	end)
	if not ok then
		-- Not allowed in this experience or on this device: the blocks stay plain.
		S.reason = tostring(why)
		return
	end
	workspace.DescendantAdded:Connect(add)
	for _, node in workspace:GetDescendants() do
		add(node)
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
