--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/models"]
	S.skin = ctx.systems["world/skin"]
	S.figures = ctx.systems["world/figures"]
	S.book = ctx.models or (ctx.world and ctx.world.site and ctx.world.site.models) or {}
end
function S:Make(name: string, options: any): Model
	local model = S.rules.build(assert(S.book[name], "Unknown model " .. name), options)
	S.skin:Mark(model, name, options)
	return model
end
-- What hangs over somebody's head and hides them from their own camera turns to
-- glass for them. Walls push the camera closer, roofs one can fly through do not.
-- Exact in 32 bits, the engine stores no more than that.
local GLASS = 0.71875
local faded: { [BasePart]: boolean } = {}
-- Things that appear while one plays, like a door that tears off. No ray meets
-- them, so whoever makes one names it here.
-- Everything built from a model at run time names itself: guests, bowls, the shoe of
-- somebody huge. Kept with its reach around the middle, measured when it is asked first.
local loose: { [Model]: number } = {}
function S:Loose(model: Model)
	loose[model] = 0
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
-- The drawn body of an avatar that is played as an animal (player/creature).
local function body(own: Instance): Instance?
	local all = workspace:FindFirstChild("Creatures")
	for _, one in if all then all:GetChildren() else {} do
		if one:GetAttribute("Of") == own.Name then
			return one
		end
	end
	return nil
end
function S:Clear(head: Vector3, eye: Vector3, own: Instance)
	local over: { [BasePart]: boolean } = {}
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	-- Who plays an animal wears its body, that is no thing in the way.
	local worn = body(own)
	-- Neither is what they sit in or carry on their back: it hangs together with them.
	local heart = own:FindFirstChild("HumanoidRootPart")
	local base = if heart and heart:IsA("BasePart") then heart.AssemblyRootPart else nil
	local function mine(part: BasePart): boolean
		return base ~= nil and part.AssemblyRootPart == base
	end
	local skip: { Instance } = { own }
	if worn then
		table.insert(skip, worn)
	end
	for _ = 1, 6 do
		params.FilterDescendantsInstances = skip
		local hit = workspace:Raycast(head, eye - head, params)
		if not hit then
			break
		end
		local part = hit.Instance :: BasePart
		table.insert(skip, part)
		if hit.Position.Y < head.Y + 2 or part.CanCollide or mine(part) then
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
	-- What somebody holds before themselves or stands at belongs into the picture.
	local way = eye - head
	local long = way.Magnitude
	local near = head + way.Unit * math.min(2.5, long * 0.4)
	-- Whoever looks out of their own head wants to see what they stand at.
	for model, wide in if long < 2 then {} else loose do
		local root = model.PrimaryPart
		if not model.Parent or not root then
			loose[model] = nil
			continue
		elseif model == worn or model:IsDescendantOf(own) or mine(root) then
			continue
		end
		local all: { Instance }? = nil
		if wide == 0 then
			all = model:GetDescendants()
			for _, one in all :: { Instance } do
				if one:IsA("BasePart") then
					wide = math.max(wide, (one.Position - root.Position).Magnitude + one.Size.Magnitude / 2)
				end
			end
			loose[model] = wide
		end
		local along = math.clamp((root.Position - near):Dot(way.Unit), 0, long)
		if (near + way.Unit * along - root.Position).Magnitude > wide then
			continue
		end
		all = all or model:GetDescendants()
		for _, one in all :: { Instance } do
			if one:IsA("BasePart") and one.Name ~= "Root" and through(one, near, eye) then
				for _, other in all :: { Instance } do
					if other:IsA("BasePart") and other.Name ~= "Root" then
						over[other] = true
					end
				end
				break
			end
		end
	end
	-- The back of a friend right before the lens fills it the same way.
	for _, p in Players:GetPlayers() do
		local who = p.Character
		local root = who and who.PrimaryPart
		if not who or not root or who == own then
			continue
		end
		local off = root.Position - eye
		local before = off:Dot(-way.Unit)
		if before > 0 and before < math.min(long - 2.5, 6) and (off + way.Unit * before).Magnitude < 3 then
			for _, all in { who, body(who) } :: { any } do
				for _, one in all:GetDescendants() do
					if one:IsA("BasePart") then
						over[one] = true
					end
				end
			end
		end
	end
	-- Lamps and garlands right beside the lens fill half of the picture although
	-- nothing stands behind them.
	local ahead = workspace.CurrentCamera and workspace.CurrentCamera.CFrame.LookVector or -way.Unit
	for _, part in workspace:GetPartBoundsInRadius(eye, 5.5) do
		local before = (part.Position - eye):Dot(ahead) > 0
		-- A lamp is solid too, but it hangs higher than anybody reaches and is small.
		local hangs = part.Position.Y > head.Y + 2 and part.Size.Magnitude < 8
		if before and (not part.CanCollide or hangs) and part.Transparency < 1 and part.Position.Y > head.Y and not part:IsDescendantOf(own) and not (worn and part:IsDescendantOf(worn)) and not mine(part) then
			over[part] = true
			for _, mesh in S.figures:Dressed(part) do
				over[mesh] = true
			end
			local set = part.Name:match("^(.-Set%d+)_")
			local name = tostring(set) .. "_"
			local all = if set and part.Parent then part.Parent:GetChildren() else {}
			for _, one in if #all < 3000 then all else {} do
				if one:IsA("BasePart") and one.Name:sub(1, #name) == name then
					over[one] = true
				end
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
	local function meet(it: Instance)
		if it.Name == "Root" and it:IsA("BasePart") and it.Parent and it.Parent:IsA("Model") then
			S:Loose(it.Parent)
		end
	end
	for _, it in workspace:GetDescendants() do
		meet(it)
	end
	workspace.DescendantAdded:Connect(meet)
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
-- What somebody wants, as a small picture in a bubble over their head. The thing
-- itself up there looks like something that forgot to fall. The bubble gets
-- warmer the closer `share` comes to 1, that is how long they still wait.
export type Wish = { gui: BillboardGui, plate: Frame, Share: (Wish, number) -> (), Destroy: (Wish) -> () }
function S:Wish(on: BasePart, model: string, high: number?): Wish
	local gui = Instance.new("BillboardGui")
	gui.Name = "Wish"
	gui.Size = UDim2.fromOffset(46, 50)
	gui.StudsOffsetWorldSpace = Vector3.new(0, high or 6, 0)
	gui.MaxDistance = 45
	gui.LightInfluence = 0
	gui.Adornee = on
	local tip = Instance.new("Frame")
	tip.Name = "Tip"
	tip.Size = UDim2.fromOffset(12, 12)
	tip.AnchorPoint = Vector2.new(0.5, 0.5)
	tip.Position = UDim2.new(0.5, 0, 0, 42)
	tip.Rotation = 45
	tip.BorderSizePixel = 0
	tip.BackgroundColor3 = S.rules.wish(0)
	tip.Parent = gui
	local plate = Instance.new("Frame")
	plate.Name = "Plate"
	plate.Size = UDim2.fromOffset(46, 42)
	plate.BorderSizePixel = 0
	plate.BackgroundColor3 = S.rules.wish(0)
	local round = Instance.new("UICorner")
	round.CornerRadius = UDim.new(0, 12)
	round.Parent = plate
	plate.Parent = gui
	S:Picture(plate, model, UDim2.new(1, -4, 1, -4), UDim2.fromOffset(2, 2))
	local view = plate:FindFirstChildOfClass("ViewportFrame")
	if view and view.CurrentCamera then
		-- So small that the thing has to fill it.
		view.CurrentCamera.FieldOfView = 23
	end
	gui.Parent = on
	local wish = { gui = gui, plate = plate } :: any
	function wish.Share(_: Wish, share: number)
		local tone = S.rules.wish(share)
		if plate.BackgroundColor3 ~= tone then
			plate.BackgroundColor3, tip.BackgroundColor3 = tone, tone
		end
	end
	function wish.Destroy(_: Wish)
		gui:Destroy()
	end
	return wish
end
return S
