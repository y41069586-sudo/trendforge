--!strict
-- Lays things down where they belong and finds out which thing a button is for.
local S = {} :: any
local up = Vector3.yAxis
-- Models that were laid down, a prompt may be about one of them.
local rested: { [Model]: boolean } = {}

local function seen(part: Instance): boolean
	return part:IsA("BasePart") and part.Transparency < 0.9
end
-- The box of a model as seen from its pivot.
local function box(model: Model): (Vector3, Vector3)
	local lo: Vector3, hi: Vector3 = Vector3.one * math.huge, Vector3.one * -math.huge
	local pivot = model:GetPivot()
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and seen(part) then
			local c, h = pivot:ToObjectSpace(part.CFrame), part.Size / 2
			local r, u, l = c.RightVector, c.UpVector, c.LookVector
			local reach = Vector3.new(
				math.abs(r.X) * h.X + math.abs(u.X) * h.Y + math.abs(l.X) * h.Z,
				math.abs(r.Y) * h.X + math.abs(u.Y) * h.Y + math.abs(l.Y) * h.Z,
				math.abs(r.Z) * h.X + math.abs(u.Z) * h.Y + math.abs(l.Z) * h.Z
			)
			lo, hi = lo:Min(c.Position - reach) :: Vector3, hi:Max(c.Position + reach) :: Vector3
		end
	end
	return if lo.X == math.huge then Vector3.zero else lo, if hi.X == -math.huge then Vector3.zero else hi
end
S.Box = function(_, model: Model): (Vector3, Vector3)
	return box(model)
end
local function rays(): RaycastParams
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map") }
	return params
end
-- The lowest point of the model comes to lie on what is below, or its back on the
-- wall. `at` is where it should be, half a stud more or less does not matter.
function S:Rest(model: Model, at: CFrame, hangs: boolean?): boolean
	local lo, hi = box(model)
	rested[model] = true
	model.Destroying:Once(function()
		rested[model] = nil
	end)
	local params = rays()
	-- Meant for a place inside of a chest or a radio: on top of that instead.
	local over, within = 1.1, OverlapParams.new()
	within.FilterType, within.FilterDescendantsInstances = params.FilterType, params.FilterDescendantsInstances
	while not hangs and over < 4 and #workspace:GetPartBoundsInRadius(at.Position + up * over, 0.05, within) > 0 do
		over += 0.5
	end
	local below = if hangs then nil else workspace:Raycast(at.Position + up * over, up * (-1.8 - over), params)
	if below then
		model:PivotTo(CFrame.new(at.X, below.Position.Y - lo.Y, at.Z) * at.Rotation)
		return true
	end
	-- Behind it, then to all other sides, the nearest wall.
	local found: RaycastResult? = nil
	for _, way in { -at.LookVector, at.RightVector, -at.RightVector, at.LookVector } do
		local hit = workspace:Raycast(at.Position, way * 4, params)
		if hit and (not found or hit.Distance < (found :: RaycastResult).Distance - 0.5) then
			found = hit
		end
	end
	if found then
		local out = (found.Normal * Vector3.new(1, 0, 1))
		if out.Magnitude > 0.5 then
			local place = found.Position + out.Unit * hi.Z
			model:PivotTo(CFrame.lookAt(place, place + out.Unit))
			return true
		end
	end
	model:PivotTo(at)
	return false
end
local function ground(at: Vector3): number?
	local best: number? = nil
	local params = rays()
	for i = 0, 3 do
		local side = Vector3.new(math.cos(i * math.pi / 2), 0, math.sin(i * math.pi / 2)) * 3
		local hit = workspace:Raycast(at + side + up, up * -12, params)
		if hit and (not best or hit.Position.Y < best) then
			best = hit.Position.Y
		end
	end
	return best
end
-- The nearest point on one of these parts.
local function onto(parts: { BasePart }, at: Vector3): (BasePart?, Vector3, number)
	local best, point, far = nil :: BasePart?, at, math.huge
	for _, part in parts do
		local h, p = part.Size / 2, part.CFrame:PointToObjectSpace(at)
		local near, d = S.rules.nearest({ h.X, h.Y, h.Z }, { p.X, p.Y, p.Z })
		if d < far then
			best, far = part, d
			point = part.CFrame * Vector3.new(near[1], near[2], near[3])
		end
	end
	return best, point, far
end
local function tie(prompt: ProximityPrompt, thing: Instance, piece: string?, at: Vector3)
	local link = prompt:FindFirstChild("Thing") :: ObjectValue?
	if not link then
		local new = Instance.new("ObjectValue")
		new.Name = "Thing"
		new.Parent = prompt
		link = new
	end
	(link :: ObjectValue).Value = thing
	prompt:SetAttribute("Piece", piece)
	local part = prompt.Parent :: BasePart
	prompt:SetAttribute("At", part.CFrame:PointToObjectSpace(at))
end
-- Marks float where the middle of a person is, so the ground is known.
local function floorOf(part: BasePart): number?
	if seen(part) then
		return ground(part.Position)
	end
	return part.Position.Y - 3 - (tonumber(part:GetAttribute("Above")) or 0)
end
local function seat(parts: { BasePart }, from: Vector3, floor: number?): Vector3
	local lo: Vector3, hi: Vector3 = Vector3.one * math.huge, Vector3.one * -math.huge
	for _, part in parts do
		local c, h = part.CFrame, part.Size / 2
		local r, u, l = c.RightVector, c.UpVector, c.LookVector
		local reach = Vector3.new(
			math.abs(r.X) * h.X + math.abs(u.X) * h.Y + math.abs(l.X) * h.Z,
			math.abs(r.Y) * h.X + math.abs(u.Y) * h.Y + math.abs(l.Y) * h.Z,
			math.abs(r.Z) * h.X + math.abs(u.Z) * h.Y + math.abs(l.Z) * h.Z
		)
		lo, hi = lo:Min(c.Position - reach) :: Vector3, hi:Max(c.Position + reach) :: Vector3
	end
	local size, middle = hi - lo, (lo + hi) / 2
	local long = math.max(size.X, size.Y, size.Z)
	local y = S.rules.height(lo.Y, hi.Y, long, floor)
	if long < S.rules.small then
		return Vector3.new(middle.X, y, middle.Z)
	end
	-- On the side people come from.
	local _, point = onto(parts, Vector3.new(from.X, y, from.Z))
	return if y > hi.Y then Vector3.new(point.X, y, point.Z) else point
end
-- This prompt is for this model.
function S:Hold(prompt: ProximityPrompt, model: Model, from: Vector3?)
	local parts = {}
	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") and seen(part) then
			table.insert(parts, part)
		end
	end
	if #parts > 0 then
		tie(prompt, model, nil, seat(parts, from or model:GetPivot().Position, floorOf(prompt.Parent :: BasePart)))
	end
end
-- A button on one point, such as the handle of a door.
function S:Grip(prompt: ProximityPrompt, part: BasePart)
	tie(prompt, part, nil, part.Position)
end
-- Finds the thing around a mark. Called by world/triggers for every prompt.
function S:Seat(prompt: ProximityPrompt, part: BasePart, about: string?)
	prompt.Style = Enum.ProximityPromptStyle.Custom
	if seen(part) then
		local size = part.Size
		local long = math.max(size.X, size.Y, size.Z)
		local flat = size.Y < 1 or size.Y < 2 and math.min(size.X, size.Z) > size.Y * 3
		if long < 2 or not flat then
			tie(prompt, part, nil, seat({ part }, part.Position, floorOf(part)))
		else
			-- A plate on the ground: above its middle.
			tie(prompt, part, nil, part.Position + up * (size.Y / 2 + 0.9))
		end
		return
	end
	local mark = part.Position
	-- Named places stand where people stand, the thing itself lies lower.
	local planned = part:GetAttribute("Above") ~= nil
	local from = if planned then mark - up * 3 else mark
	local params = OverlapParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:FindFirstChild("Map") :: Instance }
	local floor = floorOf(part) :: number
	-- What the place lies on, such as a belt, wins over somebody who stands closer.
	local under: string? = nil
	if planned then
		local hit = workspace:Raycast(from + up * 0.6, up * -2, rays())
		under = if hit then S.rules.piece(hit.Instance.Name) else nil
	end
	local label = `{prompt.ActionText} {prompt.ObjectText} {about or part.Name}`
	local best: BasePart?, least = nil, math.huge
	-- Some marks say themselves which piece they belong to.
	local own = part:GetAttribute("For") :: string?
	for _, one in workspace:GetPartBoundsInRadius(from, 7, params) do
		local size = one.Size
		-- A piece of a wall is nothing to use either, unless a huge thing is meant.
		local meant = type(own) == "string" and S.rules.piece(one.Name) == own
		if not seen(one) or S.rules.slab(size.X, size.Y, size.Z) and not meant or one.Name:match("^R_") or one.Name:match("_Post%u$") then
			continue
		end
		local piece = S.rules.piece(one.Name)
		local first: Instance? = if piece then (one.Parent :: Instance):FindFirstChild(piece .. "P0") else nil
		local of = if first then first:GetAttribute("What") else one.Name
		local h, p = size / 2, one.CFrame:PointToObjectSpace(from)
		local _, d = S.rules.nearest({ h.X, h.Y, h.Z }, { p.X, p.Y, p.Z })
		local fits = type(of) == "string" and S.rules.like(of, label)
		-- What is called the same wins over what only stands closer.
		if type(own) == "string" and piece ~= own then
			continue
		end
		-- Rugs, seams and rails at the feet are ground as well.
		if not fits and piece ~= under and one.Position.Y + size.Y / 2 < floor + 0.8 then
			continue
		end
		local rank = d - (if fits then 4 else 0) - (if under and piece == under then 3 else 0)
		if (fits or d < 5) and rank < least then
			best, least = one, rank
		end
	end
	for model in rested do
		if model.Parent and S.rules.like(model.Name, label) and (model:GetPivot().Position - from).Magnitude < 7.5 then
			S:Hold(prompt, model, from)
			return
		end
	end
	-- The door of a car, a lever on something that moves: part of a model of its own.
	local whole = part:FindFirstAncestorOfClass("Model")
	if whole and whole ~= workspace :: Instance and not whole:IsDescendantOf(workspace:WaitForChild("Map")) then
		local parts = {}
		for _, one in whole:GetDescendants() do
			if one:IsA("BasePart") and seen(one) then
				table.insert(parts, one)
			end
		end
		local nearest, point, far = onto(parts, mark)
		if nearest and far < 3 then
			tie(prompt, nearest, nil, point)
			return
		end
	end
	-- What a module laid down together with its mark is what the mark means, not a
	-- fence of the map that happens to stand close by.
	local laid = part.Parent
	if not planned and type(own) ~= "string" and laid and laid:IsA("Folder") and laid ~= workspace:FindFirstChild("Map") and laid.Name ~= "Story" then
		local parts = {}
		for _, model in laid:GetChildren() do
			for _, one in if model:IsA("Model") then model:GetDescendants() else {} do
				if one:IsA("BasePart") and seen(one) and (one.Position - mark).Magnitude < 8 then
					table.insert(parts, one)
				end
			end
		end
		local nearest, point, far = onto(parts, mark)
		if nearest and far < 1 then
			tie(prompt, nearest, nil, point)
			return
		end
	end
	-- A height was planned, but nothing is drawn near it and nothing is called so.
	if not best or (planned and least > 3.5) then
		return
	end
	local piece = S.rules.piece(best.Name)
	local parts: { BasePart } = { best }
	if piece then
		parts = {}
		for _, one in (best.Parent :: Instance):GetChildren() do
			if one:IsA("BasePart") and one.Name:sub(1, #piece) == piece and seen(one) then
				table.insert(parts, one)
			end
		end
		local first = (best.Parent :: Instance):FindFirstChild(piece .. "P0")
		prompt:SetAttribute("What", first and first:GetAttribute("What"))
	end
	local at = seat(parts, from, floor)
	local handle: BasePart? = nil
	for _, one in parts do
		handle = handle or (if one.Name:find("_Handle", 1, true) then one else nil)
	end
	if handle then
		at = handle.Position
	elseif planned then
		local point, far = select(2, onto(parts, from))
		if far > 0.9 or point.Y < floor + 2 then
			local low, high = math.huge, -math.huge
			for _, one in parts do
				low, high = math.min(low, one.Position.Y - one.Size.Y / 2), math.max(high, one.Position.Y + one.Size.Y / 2)
			end
			point = select(2, onto(parts, Vector3.new(from.X, S.rules.planned(from.Y, low, high, floor), from.Z)))
		end
		-- A book on a counter keeps its page free.
		at = point + up * 0.4
	end
	tie(prompt, best, piece, at)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/touch"]
	S.net = ctx.systems["core/net"]
end
-- Friends see it move as well.
function S:Moved(p: Player, prompt: ProximityPrompt)
	S.net:Send("all", "touch", { prompt = prompt, by = p.UserId })
end
return S
