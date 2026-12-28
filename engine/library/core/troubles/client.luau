--!strict
-- Shows what is broken where it is broken, bigger and louder the worse it gets,
-- and what is left where somebody fixed it.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local player = Players.LocalPlayer
local S = {} :: any
type Shown = { spot: string, model: Model?, holder: BasePart, tag: BillboardGui, label: TextLabel, seal: Frame, look: string, kind: any, bad: number, drawn: number, held: boolean, at: CFrame, from: number, spray: ParticleEmitter?, light: PointLight?, knock: number }
local shown: { [number]: Shown } = {}
local patches: { Instance } = {}
local folder: Folder
local red, amber, green = Color3.fromRGB(236, 66, 48), Color3.fromRGB(244, 176, 58), Color3.fromRGB(96, 214, 118)

-- The sign that tells from far away what is wrong.
local signs: { [string]: string } = { hiss = "wind", crackle = "flame", rattle = "wrench", alarm = "alert", bang = "smoke", shout = "alert" }

local function spot(name: string): BasePart?
	local map = workspace:FindFirstChild("Map")
	local found = map and map:FindFirstChild("Spot_" .. name, true)
	return if found and found:IsA("BasePart") then found else nil
end
type Look = { color: Color3, rate: number, speed: number, size: number, life: number, light: Color3? }
local looks: { [string]: Look } = {
	hiss = { color = Color3.fromRGB(238, 244, 250), rate = 34, speed = 16, size = 0.9, life = 0.5, light = nil },
	crackle = { color = Color3.fromRGB(255, 138, 40), rate = 46, speed = 9, size = 2.2, life = 0.7, light = Color3.fromRGB(255, 140, 50) },
	rattle = { color = Color3.fromRGB(190, 178, 156), rate = 8, speed = 5, size = 0.7, life = 0.6, light = nil },
	alarm = { color = Color3.fromRGB(255, 226, 120), rate = 12, speed = 12, size = 0.5, life = 0.35, light = Color3.fromRGB(255, 70, 50) },
	bang = { color = Color3.fromRGB(66, 62, 64), rate = 26, speed = 8, size = 2.6, life = 1.1, light = nil },
	shout = { color = Color3.new(1, 1, 1), rate = 0, speed = 0, size = 0, life = 0.1, light = nil },
}
local function begin(row: any)
	local kind = S.rules.find(S.cfg.kinds, row.kind)
	local place = spot(row.spot)
	if not kind or not place then
		return
	end
	local look = looks[kind.sound] or looks.hiss
	local holder = Instance.new("Part")
	holder.Name = "Sign_" .. row.kind
	holder.Size = Vector3.new(1, 1, 1)
	holder.CFrame = place.CFrame
	holder.Transparency = 1
	holder.Anchored = true
	holder.CanCollide, holder.CanQuery, holder.CanTouch = false, false, false
	holder.Parent = folder
	local gui = Instance.new("BillboardGui")
	gui.Name = "Shout"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Size = UDim2.fromOffset(150, 74)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 3.6, 0)
	gui.AlwaysOnTop = true
	gui.LightInfluence = 0
	gui.MaxDistance = 400
	gui.Adornee = holder
	local seal = Instance.new("Frame")
	seal.Name = "Seal"
	seal.AnchorPoint = Vector2.new(0.5, 1)
	seal.Position = UDim2.fromScale(0.5, 1)
	seal.Size = UDim2.fromOffset(46, 46)
	seal.BackgroundTransparency = 1
	seal.BorderSizePixel = 0
	seal.Parent = gui
	local label = Instance.new("TextLabel")
	label.Name = "Name"
	label.Size = UDim2.new(1, 0, 0, 24)
	label.BackgroundTransparency = 1
	label.TextSize = if workspace.CurrentCamera.ViewportSize.Y < 500 then 15 else 18
	label.Text = kind.name
	S.style:Loose(label, "title")
	label.Parent = gui
	gui.Parent = holder
	local spray: ParticleEmitter? = nil
	if look.rate > 0 then
		local p = Instance.new("ParticleEmitter")
		local tone: Color3 = look.color
		p.Color = ColorSequence.new(tone)
		p.LightEmission = if look.light then 0.7 else 0.1
		p.Lifetime = NumberRange.new(look.life * 0.6, look.life)
		p.Speed = NumberRange.new(look.speed * 0.6, look.speed)
		p.SpreadAngle = Vector2.new(22, 22)
		p.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, look.size), NumberSequenceKeypoint.new(1, 0) })
		p.Rate = look.rate
		p.Parent = holder
		spray = p
	end
	local light: PointLight? = nil
	if look.light then
		local l = Instance.new("PointLight")
		l.Color, l.Range, l.Brightness = look.light, 14, 2
		l.Parent = holder
		light = l
	end
	local model: Model? = nil
	if kind.model ~= "" then
		local m = S.models:Make(kind.model, { plain = true })
		m.Name = "Wreck"
		m:PivotTo(place.CFrame)
		m.Parent = folder
		S.models:Loose(m)
		model = m
	end
	shown[row.id] = { spot = row.spot, model = model, holder = holder, tag = gui, label = label, seal = seal, look = "", kind = kind, bad = row.bad, drawn = 1, held = row.held, at = place.CFrame, from = os.clock(), spray = spray, light = light, knock = 0 }
	S.style:Pop(seal, 1.8)
	if S.feel then
		S.feel:Cue("alert", place.Position)
	end
end
-- The part of the vehicle that folds up at this spot.
local function bent(v: Shown): string?
	local list = v.kind.bends
	local i = list and table.find(v.kind.spots, v.spot)
	return if i and S.deck then list[i] else nil
end
local function stop(id: number)
	local v = shown[id]
	shown[id] = nil
	if v then
		local part = bent(v)
		if part then
			S.deck:Bend(part, 0)
		end
		if S.deck then
			S.deck:Unmark(id)
		end
		v.holder:Destroy()
		if v.model then
			v.model:Destroy()
		end
	end
end
local function fixed(d: any)
	local kind = S.rules.find(S.cfg.kinds, d.kind)
	local place = spot(d.spot)
	if not kind or not place then
		return
	end
	if kind.after ~= "" then
		local patch = S.models:Make(kind.after, { plain = true })
		patch.Name = "Patch"
		-- What lies flat goes down onto the surface, what covers a wall stays there.
		local flat = patch:GetExtentsSize().Y < 0.8
		local below = if flat then workspace:Raycast(place.Position + Vector3.new(0, 1, 0), Vector3.new(0, -7, 0)) else nil
		local turn = (#patches * 1.7) % 0.7 - 0.35
		patch:PivotTo(if below then CFrame.new(below.Position) * CFrame.Angles(0, turn, 0) else place.CFrame * CFrame.Angles(0, 0, turn))
		patch.Parent = folder
		table.insert(patches, patch)
	end
	if S.feel then
		S.feel:Cue("reward", place.Position, if d.user == player.UserId then "Fixed!" else d.by)
	end
end
-- Its ring fills the worse it gets, held down it turns green.
local function seal(id: number, v: Shown, near: boolean)
	local share = math.floor(math.clamp(v.bad, 0.08, 1) * 12 + 0.5) / 12
	local tone = if v.held then green else amber:Lerp(red, math.floor(share * 3 + 0.5) / 3)
	local sign = signs[v.kind.sound] or "alert"
	local look = `{sign} {tone:ToHex()} {share}`
	if look ~= v.look then
		v.look = look
		v.seal:ClearAllChildren()
		if S.style:Painted() then
			S.style:Badge(v.seal, sign, tone, share)
		else
			local dot = Instance.new("Frame")
			dot.Name = "Dot"
			dot.AnchorPoint = Vector2.new(0.5, 0.5)
			dot.Position = UDim2.fromScale(0.5, 0.6)
			dot.Size = UDim2.fromScale(0.36 + share * 0.3, 0.36 + share * 0.3)
			dot.BackgroundColor3 = tone
			dot.BorderSizePixel = 0
			local corner = Instance.new("UICorner")
			corner.CornerRadius = UDim.new(0.5, 0)
			corner.Parent = dot
			dot.Parent = v.seal
		end
	end
	-- The words only where one can do something about it.
	v.label.Visible = near
	if S.deck then
		S.deck:Mark(id, v.at.Position, sign, tone, share)
	end
end
-- One voice for everything that is broken, it falls silent bit by bit.
local function noise(at: Vector3)
	local worst, sum = nil :: Shown?, 0
	for _, v in shown do
		if not v.held then
			sum += v.bad
			if not worst or v.bad > worst.bad then
				worst = v
			end
		end
	end
	S.hiss.Volume = math.clamp(sum * 0.11, 0, 0.42)
	S.hiss.PlaybackSpeed = 1.5 + sum * 0.18
	if worst and S.feel and os.clock() - S.knocked > 1.15 - worst.bad * 0.7 then
		S.knocked = os.clock()
		if worst.kind.sound == "rattle" or worst.kind.sound == "bang" then
			S.feel:Press(worst.at.Position, { kind = "click", pitch = 0.5, volume = 0.5 * worst.bad, body = "thud" })
		elseif worst.kind.sound == "alarm" then
			S.feel:Tone(if math.floor(os.clock() * 2) % 2 == 0 then 12 else 7, 0.12, at)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/troubles"]
	S.style = ctx.systems["ui/style"]
	S.models = ctx.systems["world/models"]
	S.feel = ctx.systems["fx/feel"]
	S.notify = ctx.systems["ui/notify"]
	S.deck = ctx.systems["vehicle/deck"]
	S.knocked = 0
	folder = Instance.new("Folder")
	folder.Name = "Broken"
	folder.Parent = workspace
	ctx.systems["core/net"].Message:Connect(function(topic: string, d: any)
		if topic == "troubles" then
			local open: { [number]: boolean } = {}
			for _, row in d do
				open[row.id] = true
				if not shown[row.id] then
					begin(row)
				end
				local v = shown[row.id]
				if v then
					v.bad, v.held = row.bad, row.held
				end
			end
			for id in table.clone(shown) do
				if not open[id] then
					stop(id)
				end
			end
		elseif topic == "trouble-fixed" then
			stop(d.id)
			fixed(d)
		elseif topic == "trouble-tool" then
			if S.notify then
				S.notify:Show("You need the " .. d.name, "info")
			end
			if S.feel then
				S.feel:Cue("deny")
			end
		elseif topic == "deck-home" then
			for _, patch in patches do
				patch:Destroy()
			end
			table.clear(patches)
		end
	end)
end
function S:Start()
	local hiss = Instance.new("Sound")
	hiss.Name = "Leaks"
	-- The rush of falling, played faster it is air through a hole. Unheard so far.
	hiss.SoundId = "rbxasset://sounds/action_falling.mp3"
	hiss.Looped = true
	hiss.Volume = 0
	hiss.Parent = SoundService
	S.hiss = hiss
	RunService.RenderStepped:Connect(function(dt: number)
		if next(shown) == nil then
			if hiss.Playing then
				hiss:Stop()
			end
			return
		end
		if not hiss.Playing then
			hiss:Play()
		end
		local now = os.clock()
		local camera = workspace.CurrentCamera
		noise(if camera then camera.CFrame.Position else Vector3.zero)
		local eye = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		for id, v in shown do
			-- It grows and trembles, held down it lies still.
			local want = if v.held then 0.55 else 0.6 + v.bad * 0.75
			local size = v.drawn + (want - v.drawn) * math.min(1, dt * 3)
			if v.model then
				if math.abs(size - v.drawn) > 0.004 then
					v.model:ScaleTo(size)
					v.drawn = size
				end
				local wild = if v.held or S.style:Still() then 0 else v.bad
				local flick = if v.kind.sound == "rattle" then 0.16 else 0.05
				v.model:PivotTo(v.at * CFrame.Angles(math.sin(now * 23) * wild * flick, 0, math.sin(now * 31) * wild * flick))
			end
			local part = bent(v)
			if part then
				S.deck:Bend(part, 32 * math.clamp((size - 0.55) / 0.8, 0, 1))
			end
			v.tag.Enabled = not v.held
			seal(id, v, eye ~= nil and (eye.Position - v.at.Position).Magnitude < 15)
			if v.spray then
				v.spray.Enabled = not v.held
				v.spray.Rate = (looks[v.kind.sound] or looks.hiss).rate * (0.4 + v.bad)
			end
			if v.light then
				v.light.Brightness = (1 + v.bad * 2) * (0.75 + 0.25 * math.sin(now * 17))
			end
		end
	end)
end
return S
