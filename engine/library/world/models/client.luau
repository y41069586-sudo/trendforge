--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/models"]
	S.skin = ctx.systems["world/skin"]
	S.figures = ctx.systems["world/figures"]
	S.book = ctx.world and ctx.world.site and ctx.world.site.models or {}
end
function S:Make(name: string, options: any): Model
	local model = S.rules.build(assert(S.book[name], "Unknown model " .. name), options)
	S.skin:Mark(model, name, options)
	return model
end
-- What hangs over somebody's head and hides them from their own camera turns to
-- glass for them. Walls push the camera closer, roofs one can fly through do not.
local GLASS = 0.72
local faded: { [BasePart]: boolean } = {}
-- Things that appear while one plays, like a door that tears off. No ray meets
-- them, so whoever makes one names it here.
local loose: { [Model]: boolean } = {}
function S:Loose(model: Model)
	loose[model] = true
end
-- Whether the line from a to b passes through a part.
local function through(part: BasePart, a: Vector3, b: Vector3): boolean
	local p, q = part.CFrame:PointToObjectSpace(a), part.CFrame:PointToObjectSpace(b)
	local way, half = q - p, part.Size / 2
	local from: number, till: number = 0, 1
	local function slab(start: number, go: number, wide: number): boolean
		if math.abs(go) < 1e-6 then
			return math.abs(start) <= wide
		end
		local one, two = (-wide - start) / go, (wide - start) / go
		from, till = math.max(from, math.min(one, two)), math.min(till, math.max(one, two))
		return from <= till
	end
	return slab(p.X, way.X, half.X) and slab(p.Y, way.Y, half.Y) and slab(p.Z, way.Z, half.Z)
end
function S:Clear(head: Vector3, eye: Vector3, own: Instance)
	local over: { [BasePart]: boolean } = {}
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	local skip: { Instance } = { own }
	for _ = 1, 6 do
		params.FilterDescendantsInstances = skip
		local hit = workspace:Raycast(head, eye - head, params)
		if not hit then
			break
		end
		local part = hit.Instance :: BasePart
		table.insert(skip, part)
		if hit.Position.Y < head.Y + 2 or part.CanCollide then
			continue
		end
		over[part] = true
		-- A roof is not one board of it. A whole carousel stays as it is.
		local model = part:FindFirstAncestorOfClass("Model")
		local all = if model then model:GetDescendants() else {}
		for _, one in if #all <= 90 then all else {} do
			if one:IsA("BasePart") and not one.CanCollide and one.Position.Y > head.Y then
				over[one] = true
			end
		end
	end
	for model in loose do
		if not model.Parent then
			loose[model] = nil
			continue
		end
		local all = model:GetDescendants()
		for _, one in all do
			if one:IsA("BasePart") and one.Name ~= "Root" and through(one, head, eye) then
				for _, other in all do
					if other:IsA("BasePart") and other.Name ~= "Root" then
						over[other] = true
					end
				end
				break
			end
		end
	end
	for part in faded do
		if not over[part] then
			if part.LocalTransparencyModifier == GLASS then
				part.LocalTransparencyModifier = 0
			end
			faded[part] = nil
		end
	end
	for part in over do
		if not faded[part] and part.LocalTransparencyModifier == 0 then
			part.LocalTransparencyModifier = GLASS
			faded[part] = true
		end
	end
end
function S:Start()
	local last = 0
	RunService.Heartbeat:Connect(function()
		if os.clock() - last < 0.1 then
			return
		end
		last = os.clock()
		local camera, own = workspace.CurrentCamera, Players.LocalPlayer.Character
		local root = own and own:FindFirstChild("HumanoidRootPart")
		if camera and own and root and root:IsA("BasePart") then
			S:Clear(root.Position + Vector3.new(0, 1.5, 0), camera.CFrame.Position, own)
		end
	end)
end
-- Pictures show the same figure as the game, as soon as it is made.
function S:Pose(model: Model, name: string)
	if not S.figures or not S.figures:Has(name) then
		return
	end
	task.spawn(function()
		local old = {}
		local left = S.figures:Left(name)
		for _, part in model:GetChildren() do
			if part:IsA("BasePart") and part.Name ~= "Root" and not left[tonumber(part.Name:match("^P(%d+)$")) or 0] then
				old[#old + 1] = part
			end
		end
		local ok, rig = pcall(S.figures.Dress, S.figures, model, name, { still = true, loose = true })
		if ok and rig then
			for _, part in old do
				part.Transparency = 1
			end
		end
	end)
end
-- A model as a small picture in a window. `flat` lays long things across it.
function S:Picture(parent: Instance, model: string, size: UDim2, at: UDim2, flat: boolean?)
	local view = Instance.new("ViewportFrame")
	view.Name = "Picture"
	view.Size = size
	view.Position = at
	view.BackgroundTransparency = 1
	view.Ambient = Color3.fromRGB(195, 198, 205)
	local camera = Instance.new("Camera")
	camera.FieldOfView = 34
	camera.Parent = view
	view.CurrentCamera = camera
	local thing = S:Make(model, { plain = true })
	local low, high = Vector3.new(99, 99, 99), Vector3.new(-99, -99, -99)
	for _, part in thing:GetChildren() do
		if part:IsA("BasePart") and part.Transparency < 1 then
			local half = part.Size / 2
			low = low:Min(part.Position - half)
			high = high:Max(part.Position + half)
		end
	end
	local middle, big = (low + high) / 2, (high - low).Magnitude
	camera.CFrame = CFrame.lookAt(middle + (if flat then Vector3.new(0.9, 0.35, 0.25) else Vector3.new(0.5, 0.25, -1)).Unit * big * 1.75, middle)
	if flat then
		camera.CFrame *= CFrame.Angles(0, 0, math.rad(-40))
	end
	thing.Parent = view
	view.Parent = parent
	S:Pose(thing, model)
end
return S
