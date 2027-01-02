--!strict
local TweenService = game:GetService("TweenService")
local S = {} :: any
local fleet: { any } = {}
local paints = {
	Color3.fromRGB(216, 67, 59),
	Color3.fromRGB(58, 160, 255),
	Color3.fromRGB(242, 193, 78),
	Color3.fromRGB(87, 199, 133),
	Color3.fromRGB(143, 123, 255),
	Color3.fromRGB(240, 138, 46),
}
local tones: { [string]: Color3 } = {
	trim = Color3.fromRGB(244, 242, 234),
	dark = Color3.fromRGB(43, 51, 59),
	tire = Color3.fromRGB(28, 30, 34),
	glass = Color3.fromRGB(150, 208, 232),
	light = Color3.fromRGB(255, 240, 190),
	stop = Color3.fromRGB(214, 48, 40),
	port = Color3.fromRGB(230, 60, 52),
	starboard = Color3.fromRGB(70, 214, 110),
	metal = Color3.fromRGB(176, 182, 190),
	leather = Color3.fromRGB(58, 46, 42),
	seat = Color3.fromRGB(128, 74, 48),
	face = Color3.fromRGB(24, 28, 34),
	mark = Color3.fromRGB(240, 240, 232),
	warn = Color3.fromRGB(236, 86, 60),
}
local materials: { [string]: Enum.Material } = {
	glass = Enum.Material.Glass,
	light = Enum.Material.Neon,
	mark = Enum.Material.Neon,
	warn = Enum.Material.Neon,
	port = Enum.Material.Neon,
	starboard = Enum.Material.Neon,
	metal = Enum.Material.Metal,
	leather = Enum.Material.Leather,
	seat = Enum.Material.Leather,
	tire = Enum.Material.Rubber,
}
local function piece(v: any, at: CFrame, color: Color3): BasePart
	local part: BasePart
	if v.shape == "wedge" then
		part = Instance.new("WedgePart")
	else
		local block = Instance.new("Part")
		if v.shape == "wheel" or v.shape == "rod" then
			block.Shape = Enum.PartType.Cylinder
		elseif v.shape == "ball" then
			block.Shape = Enum.PartType.Ball
		end
		part = block
	end
	part.Size = Vector3.new(v.w, v.h, v.d)
	part.CFrame = at
		* CFrame.new(v.x, v.y, v.z)
		* CFrame.Angles(math.rad(v.rx or 0), math.rad(v.ry or 0), 0)
		* CFrame.Angles(0, 0, math.rad(v.rz or 0))
	part.Color = tones[v.c] or color
	part.Material = materials[v.c] or Enum.Material.SmoothPlastic
	part.Transparency = if v.c == "glass" then 0.72 elseif v.c == "none" then 1 else 0
	part.CastShadow = v.c ~= "glass"
	part.CanCollide = v.solid == true
	part.Massless = not v.solid
	-- Thrust and steering come from the vehicle system, so the plate slides.
	part.CustomPhysicalProperties = PhysicalProperties.new(0.7, 0.02, 0, 100, 1)
	return part
end
local function doorAt(door: any, open: number): CFrame
	local h = door.hinge
	return CFrame.new(door.at[1], door.at[2], door.at[3] + door.slide * open)
		* CFrame.new(h[1], h[2], h[3])
		* CFrame.Angles(0, math.rad(door.open * open) * door.side, 0)
		* CFrame.new(-h[1], -h[2], -h[3])
end
-- Swings or slides all doors of one side, 1 is open. Nothing at 0 lets go of them.
local function swing(model: Model, side: number, to: number)
	for _, weld in model:GetDescendants() do
		if weld:IsA("Weld") and (weld:GetAttribute("Side") == side or weld:GetAttribute("Side") == 0) then
			local door = S.rules.doors[model.Name][weld:GetAttribute("Door") :: number]
			local rest = weld:GetAttribute("Rest") :: CFrame
			TweenService:Create(weld, TweenInfo.new(0.35, Enum.EasingStyle.Quad), { C0 = doorAt(door, to) * rest }):Play()
		end
	end
end
-- Pieces that stay where they are, held by the seat.
local function hold(seat: BasePart, part: BasePart, model: Instance)
	local weld = Instance.new("WeldConstraint")
	weld.Part0 = seat
	weld.Part1 = part
	weld.Parent = part
	part.Parent = model
end
local function board(p: Player, model: Model, side: number)
	local seat = model.PrimaryPart
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	if not seat or not seat:IsA("Seat") or seat.Occupant or not h or h.Sit or h.Health <= 0 then
		return
	end
	swing(model, side, 1)
	-- The door is open before somebody climbs in.
	task.delay(0.35, function()
		if seat.Parent and not seat.Occupant and h.Health > 0 and not h.Sit then
			seat.Disabled = false
			seat:Sit(h)
		end
		task.wait(0.45)
		if model.Parent then
			swing(model, side, 0)
		end
	end)
end
-- Beside the vehicle and never on its roof. In the air there is no beside.
local function set(h: Humanoid, seat: BasePart, kind: string)
	local character = h.Parent
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not character or not character:IsA("Model") or not root or not root:IsA("BasePart") then
		return
	end
	task.wait(0.1)
	-- Whom the game has taken elsewhere stays there.
	if seat.Parent and character.Parent and h.Health > 0 and not h.Sit and (root.Position - seat.Position).Magnitude < 14 then
		character:PivotTo(seat.CFrame * CFrame.new(-S.rules.beside[kind], 3 - S.rules.rest(kind) + 0.2, 0))
	end
end
function S:Out(p: Player)
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	local seat = h and h.SeatPart
	if h and seat and seat:GetAttribute("Garage") then
		h.Sit = false
	end
end
function S:Build(kind: string, at: CFrame, color: Color3): Model
	local model = Instance.new("Model")
	model.Name = kind
	local seat = Instance.new("Seat")
	seat.Size = Vector3.new(2, 0.4, 2)
	seat.CFrame = at
	seat.Color = tones.seat
	seat.Transparency = 1
	seat.CanCollide = false
	-- One gets in at the door, not by bumping into the seat.
	seat.Disabled = true
	seat:SetAttribute("Garage", kind)
	seat.Parent = model
	model.PrimaryPart = seat
	for _, v in S.rules.models[kind] do
		hold(seat, piece(v, at, color), model)
	end
	-- What hands move. Whoever sits there sees an own one that follows at once.
	local hands = Instance.new("Folder")
	hands.Name = "Hands"
	hands.Parent = model
	for _, row in S.rules.moving[kind] do
		local on = at * CFrame.new(row.at[1], row.at[2], row.at[3]) * CFrame.Angles(math.rad(row.tilt), 0, 0)
		for _, v in row.pieces do
			local part = piece(v, on, color)
			part.Name = tostring(#hands:GetChildren() + 1)
			hold(seat, part, hands)
		end
	end
	for i, door in S.rules.doors[kind] do
		local grip: BasePart? = nil
		for _, v in door.pieces do
			-- The left door is the right one in a mirror.
			local mirrored = table.clone(v)
			if door.side < 0 then
				mirrored.x = -v.x
			end
			local part = piece(mirrored, at * doorAt(door, 0), color)
			local weld = Instance.new("Weld")
			weld.Part0 = seat
			local rest = (at * doorAt(door, 0)):ToObjectSpace(part.CFrame)
			weld:SetAttribute("Rest", rest)
			weld:SetAttribute("Door", i)
			weld:SetAttribute("Side", door.side)
			weld.C0 = doorAt(door, 0) * rest
			weld.Part1 = part
			weld.Parent = part
			part.Parent = model
			grip = if grip == nil or v.c == "metal" and v.x > 0 then part else grip
		end
		if grip then
			local handle: BasePart = grip
			local prompt = Instance.new("ProximityPrompt")
			prompt.ActionText = if kind == "plane" then "Climb in" else "Get in"
			prompt.MaxActivationDistance = 9
			prompt.HoldDuration = 0.2
			prompt.RequiresLineOfSight = false
			prompt.Triggered:Connect(function(p: Player)
				local root = p.Character and p.Character.PrimaryPart
				if prompt.Enabled and root and (root.Position - handle.Position).Magnitude < 12 then
					S.touch:Moved(p, prompt)
					if S.feel then
						S.feel:Cue(p, "open", { at = handle.Position })
					end
					board(p, model, door.side)
				end
			end)
			prompt.Parent = handle
			S.touch:Grip(prompt, handle)
		end
	end
	local last: Humanoid? = nil
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		local now = seat.Occupant
		for _, prompt in model:GetDescendants() do
			if prompt:IsA("ProximityPrompt") then
				prompt.Enabled = now == nil
			end
		end
		if not now then
			seat.Disabled = true
			if last then
				local side = S.rules.doors[kind][1].side
				swing(model, side, 1)
				task.delay(0.9, function()
					if model.Parent then
						swing(model, side, 0)
					end
				end)
				task.spawn(set, last, seat, kind)
			end
		end
		last = now
	end)
	model.Parent = workspace
	return model
end
local function park(slot: any)
	if slot.model then
		slot.model:Destroy()
	end
	slot.model = S:Build(slot.kind, slot.at, slot.color)
	slot.left = nil
	S.systems[if slot.kind == "plane" then "vehicle/aircraft" else "vehicle/car"]:Register(slot.model.PrimaryPart)
	-- The height over the field it started from.
	slot.model.PrimaryPart:SetAttribute("Ground", slot.at.Position.Y)
end
-- Seats of all parked or driven vehicles of a kind.
function S:Seats(kind: string): { Seat }
	local out: { Seat } = {}
	for _, slot in fleet do
		local seat = slot.kind == kind and slot.model.PrimaryPart
		if seat and seat.Parent then
			table.insert(out, seat)
		end
	end
	return out
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["vehicle/garage"]
	S.world = ctx.world
	S.touch = ctx.systems["world/touch"]
	S.feel = ctx.systems["fx/feel"]
	ctx.systems["core/net"]:Bind("garage-out", {}, function(p: Player)
		S:Out(p)
		return true
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, r in (if S.world and S.world.site then S.world.site.routes else {}) :: { any } do
		local model = map:WaitForChild(r.id)
		local kind = if r.kind == "track" then "car" elseif r.kind == "runway" then "plane" else nil
		local deck = kind and model:FindFirstChild("S1_Deck")
		if not kind or not deck or not deck:IsA("BasePart") then
			continue
		end
		local gate = model:FindFirstChild("Gate1")
		-- Travel leads along +Z of a gate. Vehicles face -Z, so they turn round.
		local top = deck.CFrame * CFrame.new(0, deck.Size.Y / 2, -deck.Size.Z / 2)
		local line = if gate and gate:IsA("BasePart")
			then gate.CFrame * CFrame.new(0, deck.Position.Y + deck.Size.Y / 2 - gate.Position.Y, 0)
			else top * CFrame.new(0, 0, 30)
		for i = 1, if kind == "plane" then math.min(3, S.cfg.slots) else S.cfg.slots do
			local x, back = S.rules.slot(i, r.width, if kind == "plane" then 16 else 12)
			local at = if kind == "plane" then top * CFrame.new(0, 0, 14 + (i - 1) * 24) else line * CFrame.new(x, 0, -back)
			local slot = {
				kind = kind,
				at = at * CFrame.new(0, S.rules.rest(kind) + 0.15, 0) * CFrame.Angles(0, math.pi, 0),
				color = paints[(i - 1) % #paints + 1],
			}
			table.insert(fleet, slot)
			park(slot)
		end
	end
	while #fleet > 0 do
		task.wait(1)
		for _, slot in fleet do
			local seat = slot.model.PrimaryPart
			if not seat or not seat.Parent or seat.Position.Y < slot.at.Position.Y - 60 then
				park(slot)
			elseif seat.Occupant or (seat.Position - slot.at.Position).Magnitude < 6 then
				slot.left = nil
			else
				slot.left = (slot.left or 0) + 1
				if slot.left >= S.cfg.idle then
					park(slot)
				end
			end
		end
	end
end
return S
