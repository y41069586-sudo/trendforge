--!strict
-- Draws what comes: the surface, the wall of water, the whirl, the ring under a thing that falls, the shaking.
local RunService = game:GetService("RunService")
local S = {} :: any
local kinds: { [string]: any } = {}
local live: any = nil
local parts: { BasePart } = {}
local loose: { Model } = {}
S.Falls = 0
local function clear()
	for _, part in parts do
		part:Destroy()
	end
	for _, model in loose do
		model:Destroy()
	end
	table.clear(parts)
	table.clear(loose)
	local _, human = S.kit:Body()
	if human then
		human.CameraOffset = Vector3.zero
	end
end
local function slab(name: string, size: Vector3, color: string, clearness: number): BasePart
	local part = S.kit:Part(name, size, CFrame.new(live.at - Vector3.new(0, 400, 0)), Color3.fromHex(color))
	part.Transparency = clearness
	part.CastShadow = false
	table.insert(parts, part)
	return part
end
local function build(k: any)
	clear()
	local wide = S.cfg.radius * 2
	if k.shape == "rise" then
		slab("Surface", Vector3.new(wide, 1, wide), k.color, 0.25).Material = Enum.Material.Glass
	elseif k.shape == "wave" then
		for i = 1, 3 do
			slab("Wave" .. i, Vector3.new(wide, k.high * (1 - (i - 1) * 0.28), k.size * 0.5), if i == 3 then "#ffffff" else k.color, 0.15 + i * 0.08).Material = Enum.Material.Glass
		end
	elseif k.shape == "whirl" then
		for i = 1, 9 do
			local part = slab("Ring" .. i, Vector3.new(3.2, k.size * (0.3 + i * 0.19), k.size * (0.3 + i * 0.19)), k.color, 0.45 + i * 0.03) :: any
			part.Shape = Enum.PartType.Cylinder
		end
		if k.model ~= "" then
			for _ = 1, 5 do
				local model = S.models:Make(k.model, {})
				S.models:Loose(model)
				model.Parent = workspace
				table.insert(loose, model)
			end
		end
	end
end
local function draw()
	local d = live
	if not d then
		return
	end
	local k = kinds[d.key]
	local t = workspace:GetServerTimeNow()
	local share = math.clamp((t - d.from) / (d.till - d.from), 0, 1)
	if t < d.from then
		return
	end
	if k.shape == "rise" then
		local level = S.rules.level(share) * k.high
		parts[1].CFrame = CFrame.new(d.at + Vector3.new(0, level - 0.5 + (if S.style:Still() then 0 else math.sin(t * 1.4) * 0.15), 0))
	elseif k.shape == "wave" then
		local way, far = S.rules.wave(d.seed, share, S.cfg.radius)
		local crest = S.rules.crest(share)
		for i, part in parts do
			local high = part.Size.Y
			part.CFrame = CFrame.lookAt(Vector3.zero, way) + d.at + way * (far + (2 - i) * k.size * 0.4) + Vector3.new(0, high * (crest - 0.5) + (if i == 3 then k.high * 0.35 * crest else 0), 0)
		end
	elseif k.shape == "whirl" then
		local eye = d.at + S.rules.whirl(d.seed * 20, t - d.from, S.cfg.radius)
		for i, part in parts do
			local sway = Vector3.new(math.sin(t * 2.1 + i * 0.5), 0, math.cos(t * 1.7 + i * 0.5)) * i * 0.35
			part.CFrame = CFrame.new(eye + sway + Vector3.new(0, i * 3 - 1.5, 0)) * CFrame.Angles(0, t * (9 - i * 0.5), math.pi / 2)
		end
		for i, model in loose do
			local a = t * 3 + i * 1.26
			model:PivotTo(CFrame.new(eye + Vector3.new(math.sin(a), 0, math.cos(a)) * k.size * (0.7 + i * 0.1) + Vector3.new(0, 4 + i * 3.5, 0)) * CFrame.Angles(a, a * 1.3, 0))
		end
	elseif k.shape == "quake" then
		local _, human = S.kit:Body()
		if human then
			local power = if S.style:Still() then 0 else 0.35 * math.min(1, share * 6, (1 - share) * 6)
			human.CameraOffset = Vector3.new(math.noise(t * 9, 0) * power, math.noise(0, t * 11) * power, 0)
		end
	end
end
local function debris(d: any)
	local k = kinds[d.key]
	S.Falls += 1
	local ring = S.kit:Part("Landing", Vector3.new(0.15, d.size * 2, d.size * 2), CFrame.new(d.at + Vector3.new(0, 0.15, 0)) * CFrame.Angles(0, 0, math.pi / 2), Color3.fromHex(k.color)) :: any
	ring.Shape = Enum.PartType.Cylinder
	ring.Material = Enum.Material.Neon
	ring.Transparency = 0.75
	local thing: any
	if k.model ~= "" then
		thing = S.models:Make(k.model, {})
		S.models:Loose(thing)
		thing.Parent = workspace
	else
		thing = S.kit:Part("Falling", Vector3.one * math.min(8, d.size * 0.5), CFrame.new(d.at + Vector3.new(0, 160, 0)), Color3.fromHex(k.color))
		thing.Material = Enum.Material.Slate
	end
	local from = workspace:GetServerTimeNow()
	task.spawn(function()
		while true do
			local share = math.clamp((workspace:GetServerTimeNow() - from) / math.max(0.1, d.lands - from), 0, 1)
			ring.Transparency = 0.75 - share * 0.45
			thing:PivotTo(CFrame.new(d.at + Vector3.new(0, 150 * (1 - share * share), 0)) * CFrame.Angles(share * 5, share * 3, 0))
			if share >= 1 then
				break
			end
			RunService.Heartbeat:Wait()
		end
		if S.feel then
			S.feel:Press(d.at, { kind = "click", body = "thud", note = -12, volume = 1 })
		end
		ring:Destroy()
		task.wait(0.6)
		thing:Destroy()
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/disasters"]
	S.kit = ctx.systems["core/kit"]
	S.models = ctx.systems["world/models"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	ctx.systems["core/net"].Message:Connect(function(topic: string, d: any)
		if topic == "disaster" then
			if d.key == "" then
				live = nil
				clear()
			elseif not live or live.mark ~= d.mark then
				live = d
				build(kinds[d.key])
				if S.feel then
					S.feel:Cue("alert")
				end
			end
		elseif topic == "debris" then
			debris(d)
		end
	end)
end
function S:Start()
	RunService.RenderStepped:Connect(draw)
end
--- What is drawn just now, for own effects: {key, from, till, seed, at} or nil.
function S:Now(): any
	return live
end
return S
