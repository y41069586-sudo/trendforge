--!strict
-- Turning, bobbing and the flight to whoever takes one. Nothing here decides anything.
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
type One = { model: Model, kind: any, home: Vector3, phase: number, from: Vector3?, born: number, hidden: boolean }
local all: { [Instance]: One } = {}
local mine: { [string]: number } = {}
S.Count = 0
local function show(one: One, on: boolean)
	if one.hidden == not on then
		return
	end
	one.hidden = not on
	for _, part in one.model:GetDescendants() do
		if part:IsA("BasePart") then
			part.LocalTransparencyModifier = if on then 0 else 1
		end
	end
end
local function add(model: Instance)
	local kind = S.kinds[model:GetAttribute("Key") :: string]
	local home = model:GetAttribute("Home") :: Vector3?
	if not model:IsA("Model") or not kind or not home then
		return
	end
	model.Destroying:Once(function()
		all[model] = nil
	end)
	local owner = model:GetAttribute("Owner") :: number?
	local one: One = { model = model, kind = kind, home = home, phase = (home.X * 0.37 + home.Z * 0.61) % 6, from = model:GetAttribute("From") :: Vector3?, born = os.clock(), hidden = false }
	all[model] = one
	if owner and owner ~= player.UserId then
		show(one, false)
		all[model] = nil
	end
end
local function turn()
	local camera = workspace.CurrentCamera
	local eye = if camera then camera.CFrame.Position else Vector3.zero
	local now = os.clock()
	local still = S.style:Still()
	for model, one in all do
		if (one.home - eye).Magnitude > 160 then
			continue
		end
		local id = model:GetAttribute("Pick") :: string
		local here = not model:GetAttribute("Gone") and now >= (mine[id] or 0)
		show(one, here)
		if not here then
			continue
		end
		local at = one.home
		local age = now - one.born
		if one.from and age < 0.45 then
			-- It jumps out of what it came from and lands where it lies.
			local s = age / 0.45
			at = (one.from :: Vector3):Lerp(one.home, s) + Vector3.new(0, math.sin(s * math.pi) * 3, 0)
		end
		if not still then
			at += Vector3.new(0, math.sin(now * 2 + one.phase) * one.kind.bob / 2, 0)
		end
		one.model:PivotTo(CFrame.new(at) * CFrame.Angles(0, if still then one.phase else now * one.kind.turn * math.pi * 2 + one.phase, 0))
	end
end
-- What was taken flies into the body, smaller and smaller.
local function fly(d: any)
	local kind = S.kinds[d.key]
	local root = S.kit:Body()
	if not kind or not root then
		return
	end
	S.Count += 1
	local spark = S.kit:Part("Spark", Vector3.one * 0.7, CFrame.new(d.at), Color3.fromHex(kind.color))
	spark.Material = Enum.Material.Neon
	spark.Shape = Enum.PartType.Ball
	local goal = TweenService:Create(spark, TweenInfo.new(0.18, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = root.Position, Size = Vector3.one * 0.15 })
	goal:Play()
	task.delay(0.2, function()
		spark:Destroy()
	end)
	if S.feel then
		if d.n > 1 then
			-- Each one in a row sounds a step higher.
			S.feel:Press(d.at, { kind = "click", body = "bell", note = math.min(24, d.n), volume = 0.5 })
		else
			S.feel:Cue("collect", d.at)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.kit = ctx.systems["core/kit"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.kinds = {}
	for _, kind in cfg.kinds do
		S.kinds[kind.key] = kind
	end
	ctx.systems["core/net"].Message:Connect(function(topic: string, d: any)
		if topic == "picked" then
			if d.own then
				mine[d.id] = if d.back then os.clock() + d.back else math.huge
			end
			fly(d)
		end
	end)
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickPickup"):Connect(add)
	for _, model in CollectionService:GetTagged("RisebrickPickup") do
		add(model)
	end
	RunService.RenderStepped:Connect(turn)
end
return S
