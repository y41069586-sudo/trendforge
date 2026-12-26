--!strict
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
}
function S:Build(kind: string, at: CFrame, color: Color3): Model
	local model = Instance.new("Model")
	model.Name = kind
	local seat = Instance.new("Seat")
	seat.Size = Vector3.new(2, 0.4, 2)
	seat.CFrame = at
	seat.Color = tones.dark
	seat.CanCollide = false
	seat.Parent = model
	model.PrimaryPart = seat
	for _, v in S.rules.models[kind] do
		local part = Instance.new("Part")
		part.Size = Vector3.new(v.w, v.h, v.d)
		part.CFrame = at * CFrame.new(v.x, v.y, v.z)
		if v.shape == "wheel" then
			part.Shape = Enum.PartType.Cylinder
		end
		part.Color = tones[v.c] or color
		part.Material = if v.c == "glass"
			then Enum.Material.Glass
			elseif v.c == "light" then Enum.Material.Neon
			else Enum.Material.SmoothPlastic
		part.CanCollide = v.solid == true
		part.Massless = not v.solid
		-- Thrust and steering come from the vehicle system, so the plate slides.
		part.CustomPhysicalProperties = PhysicalProperties.new(0.7, 0.02, 0, 100, 1)
		local weld = Instance.new("WeldConstraint")
		weld.Part0 = seat
		weld.Part1 = part
		weld.Parent = part
		part.Parent = model
	end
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
