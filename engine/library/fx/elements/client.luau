--!strict
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local S = {} :: any
local auras: { [Instance]: Instance } = {}
local folder: Folder
local function textured(emitter: ParticleEmitter, spark: string)
	if spark ~= "sparkles" then
		emitter.Texture = `rbxasset://textures/particles/{spark}_main.dds`
	end
end
local function part(shape: Enum.PartType, size: Vector3, at: CFrame, color: Color3): Part
	local p = Instance.new("Part")
	p.Shape = shape
	p.Anchored = true
	p.CanCollide, p.CanTouch, p.CanQuery, p.CastShadow = false, false, false, false
	p.Material = Enum.Material.Neon
	p.Color = color
	p.Size = size
	p.CFrame = at
	p.Parent = folder
	return p
end
--- An emitter in the look of an element on any part.
function S:Emitter(parent: Instance, element: string, size: number): ParticleEmitter
	local look = S.rules.looks[element] or S.rules.looks.magic
	local e = Instance.new("ParticleEmitter")
	e.Name = "Element"
	e.Color = ColorSequence.new(Color3.fromHex(look.second), Color3.fromHex(look.main))
	e.LightEmission = look.glow
	e.Lifetime = NumberRange.new(0.4, 0.9)
	e.Speed = NumberRange.new(size * 0.5, size * 2)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Acceleration = Vector3.new(0, look.rise, 0)
	e.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, size * 0.22), NumberSequenceKeypoint.new(1, 0) })
	e.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(0.7, 0.2), NumberSequenceKeypoint.new(1, 1) })
	if look.spin then
		e.Rotation = NumberRange.new(0, 360)
		e.RotSpeed = NumberRange.new(-180, 180)
	end
	textured(e, look.spark)
	e.Parent = parent
	return e
end
--- Something flies apart at one point.
function S:Burst(at: Vector3, element: string, size: number)
	local look = S.rules.looks[element] or S.rules.looks.magic
	local ball = part(Enum.PartType.Ball, Vector3.one * size * 0.3, CFrame.new(at), Color3.fromHex(look.main))
	ball.Transparency = 0.25
	local e = S:Emitter(ball, element, size)
	e.Enabled = false
	e:Emit(math.clamp(math.floor(size * 3), 6, 40))
	if S.style:Still() then
		ball.Transparency = 0.6
	else
		TweenService:Create(ball, TweenInfo.new(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = Vector3.one * size * 1.6, Transparency = 1 }):Play()
	end
	Debris:AddItem(ball, 1)
end
local function line(a: Vector3, b: Vector3, width: number, color: Color3, seconds: number)
	local way = b - a
	if way.Magnitude < 0.05 then
		return
	end
	local p = part(Enum.PartType.Block, Vector3.new(width, width, way.Magnitude), CFrame.lookAt((a + b) / 2, b), color)
	TweenService:Create(p, TweenInfo.new(seconds), { Transparency = 1, Size = Vector3.new(width * 0.2, width * 0.2, way.Magnitude) }):Play()
	Debris:AddItem(p, seconds + 0.1)
end
--- A jagged line, for lightning and everything that jumps.
function S:Bolt(from: Vector3, to: Vector3, element: string, width: number)
	local look = S.rules.looks[element] or S.rules.looks.lightning
	local points = S.rules.zigzag(from, to, math.clamp(math.floor((to - from).Magnitude / 5), 2, 10), width * 3, math.random)
	for i = 1, #points - 1 do
		line(points[i], points[i + 1], width, Color3.fromHex(look.main), 0.25)
	end
end
--- A straight line, for shots and lasers.
function S:Beam(from: Vector3, to: Vector3, element: string, width: number)
	local look = S.rules.looks[element] or S.rules.looks.light
	line(from, to, width, Color3.fromHex(look.main), 0.12)
end
--- A round area on the ground that stays for a while.
function S:Field(at: Vector3, size: number, element: string, seconds: number)
	local look = S.rules.looks[element] or S.rules.looks.magic
	local disc = part(Enum.PartType.Cylinder, Vector3.new(0.15, size * 2, size * 2), CFrame.new(at + Vector3.new(0, 0.12, 0)) * CFrame.Angles(0, 0, math.pi / 2), Color3.fromHex(look.main))
	disc.Transparency = 0.55
	local e = S:Emitter(disc, element, math.min(4, size * 0.5))
	e.Rate = math.clamp(size * 2, 6, 30)
	Debris:AddItem(disc, seconds)
end
local function aura(thing: Instance)
	local function draw()
		if auras[thing] then
			auras[thing]:Destroy()
			auras[thing] = nil :: any
		end
		local element = thing:GetAttribute("Aura") :: string?
		local root: any = if thing:IsA("Model") then thing.PrimaryPart or thing:FindFirstChildWhichIsA("BasePart", true) elseif thing:IsA("BasePart") then thing else nil
		if element and root then
			local e = S:Emitter(root, element, 2.4)
			e.Rate = if S.style:Still() then 4 else 14
			auras[thing] = e
		end
	end
	thing:GetAttributeChangedSignal("Aura"):Connect(draw)
	thing.Destroying:Once(function()
		auras[thing] = nil :: any
	end)
	draw()
end
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["fx/elements"]
	S.style = ctx.systems["ui/style"]
	folder = Instance.new("Folder")
	folder.Name = "Elements"
	folder.Parent = workspace
	ctx.systems["core/net"].Message:Connect(function(topic, d)
		if topic ~= "element" then
			return
		end
		if d.kind == "burst" then
			S:Burst(d.at, d.element, d.size or 4)
		elseif d.kind == "bolt" then
			S:Bolt(d.at, d.to, d.element, d.size or 0.3)
		elseif d.kind == "beam" then
			S:Beam(d.at, d.to, d.element, d.size or 0.15)
		elseif d.kind == "field" then
			S:Field(d.at, d.size or 8, d.element, d.seconds or 3)
		end
	end)
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickAura"):Connect(aura)
	for _, thing in CollectionService:GetTagged("RisebrickAura") do
		aura(thing)
	end
end
return S
