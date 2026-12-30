--!strict
-- Plays cues: notes, particles, floating numbers, camera kicks. Keeps the music
-- going and lets every button answer.
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local SoundService = game:GetService("SoundService")
local GuiService = game:GetService("GuiService")
local Debris = game:GetService("Debris")
local player = Players.LocalPlayer
local S = {} :: any
local voices = 0
local heat = 0
local offset = 0
local baseFov: number? = nil

local function play(id: string, speed: number, volume: number, delay: number?)
	if volume <= 0.001 or voices >= 28 then
		return
	end
	voices += 1
	task.delay(delay or 0, function()
		local sound = Instance.new("Sound")
		sound.SoundId = id
		sound.PlaybackSpeed = speed
		sound.Volume = volume
		sound.Parent = SoundService
		sound.Ended:Once(function()
			sound:Destroy()
		end)
		sound.Destroying:Once(function()
			voices -= 1
		end)
		Debris:AddItem(sound, 6)
		sound:Play()
	end)
end
local function burst(at: Vector3, color: Color3, count: number)
	local holder = Instance.new("Part")
	holder.Anchored = true
	holder.CanCollide = false
	holder.CanQuery = false
	holder.CanTouch = false
	holder.Transparency = 1
	holder.Size = Vector3.new(1, 1, 1)
	holder.Position = at
	-- Sparks fly out and fall, a second emitter leaves a soft glow.
	local sparks = Instance.new("ParticleEmitter")
	sparks.Enabled = false
	sparks.Color = ColorSequence.new(Color3.new(1, 1, 1), color)
	sparks.LightEmission = 0.8
	sparks.Lifetime = NumberRange.new(0.45, 0.9)
	sparks.Speed = NumberRange.new(10, 22)
	sparks.SpreadAngle = Vector2.new(180, 180)
	sparks.Acceleration = Vector3.new(0, -38, 0)
	sparks.Drag = 2
	sparks.Rotation = NumberRange.new(0, 360)
	sparks.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.9),
		NumberSequenceKeypoint.new(1, 0),
	})
	sparks.Parent = holder
	local light = Instance.new("PointLight")
	light.Color = color
	light.Range = 14
	light.Brightness = 3
	light.Parent = holder
	holder.Parent = workspace
	sparks:Emit(count)
	TweenService:Create(light, TweenInfo.new(0.5), { Brightness = 0 }):Play()
	Debris:AddItem(holder, 1.4)
end
-- Words that still hang in the air: the next ones go below them, and a sentence
-- stays as long as it takes to read it.
local hanging: { { at: Vector3, line: number, till: number, text: string, gui: Instance?, warns: boolean } } = {}
-- Words that would only repeat or drown what the screen says already.
local function drowned(text: string): boolean
	return player:GetAttribute("Watching") ~= nil
		or player:GetAttribute("Hidden") == true
		or player:GetAttribute("Gripping") == true
		or S.rules.same(text, player:GetAttribute("Now"), player:GetAttribute("Focus"), player:GetAttribute("Objective"))
end
local function float(at: Vector3, text: string, color: Color3, warns: boolean)
	local now = os.clock()
	local long = math.clamp(0.9 + (#text - 8) * 0.045, if warns then 2.4 else 0.9, 2.8)
	local line = 0
	for _, other in hanging do
		if other.till > now and other.text == text and (other.at - at).Magnitude < 40 then
			return
		end
	end
	for i = #hanging, 1, -1 do
		local other = hanging[i]
		if other.till < now or (warns and other.warns) then
			-- One warning at a time, the new one is the one that counts.
			if other.gui and other.till >= now then
				other.gui:Destroy()
			end
			table.remove(hanging, i)
		elseif (other.at - at).Magnitude < 12 then
			line = math.max(line, other.line + 1)
		end
	end
	line %= 4
	local entry: any = { at = at, line = line, till = now + long, text = text, warns = warns }
	table.insert(hanging, entry)
	local holder = Instance.new("Attachment")
	holder.WorldPosition = at + Vector3.new(0, 3, 0)
	holder.Parent = workspace.Terrain
	local gui = Instance.new("BillboardGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	entry.gui = gui
	gui.Size = UDim2.fromOffset(220, 44)
	gui.AlwaysOnTop = true
	gui.LightInfluence = 0
	gui.Adornee = holder
	gui.SizeOffset = Vector2.new(0, -line)
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	S.style:Loose(label, "title")
	label.TextSize = if #text > 6 then 20 else 30
	label.Text = text
	-- Bright on every ground: a dark red on brown wood is read by nobody.
	label.TextColor3 = Color3.new(S.rules.bright(color.R, color.G, color.B))
	if warns then
		-- A warning stands on a plate of its own and jumps out once.
		label.AnchorPoint = Vector2.new(0.5, 0.5)
		label.Position = UDim2.fromScale(0.5, 0.5)
		label.Size = UDim2.fromOffset(math.clamp(#text * 13 + 30, 90, 420), 38)
		label.TextSize = 25
		label.TextWrapped = false
		label.BackgroundTransparency = 0.12
		label.BackgroundColor3 = color:Lerp(Color3.new(0, 0, 0), 0.62)
		label.TextColor3 = Color3.fromRGB(255, 246, 228)
		gui.Size = UDim2.fromOffset(420, 44)
		local round = Instance.new("UICorner")
		round.CornerRadius = UDim.new(0, 8)
		round.Parent = label
		local scale = Instance.new("UIScale")
		scale.Scale = 0.6
		scale.Parent = label
		TweenService:Create(scale, TweenInfo.new(0.28, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	end
	label.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	-- Short words fly up, a sentence hardly moves while somebody reads it.
	local rise = if #text > 12 then 1 else 4
	TweenService:Create(gui, TweenInfo.new(long, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { StudsOffset = Vector3.new(0, rise, 0) }):Play()
	local still = if #text > 12 then long - 0.5 else 0
	task.delay(still, function()
		TweenService:Create(label, TweenInfo.new(long - still, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { TextTransparency = 1, TextStrokeTransparency = 1, BackgroundTransparency = 1 }):Play()
	end)
	Debris:AddItem(gui, long + 0.1)
	Debris:AddItem(holder, long + 0.1)
end
-- The thing that was used lights up for a moment.
local function glow(part: Instance, color: Color3)
	local light = Instance.new("Highlight")
	light.Adornee = part
	light.FillColor = color
	light.FillTransparency = 0.55
	light.OutlineColor = Color3.new(1, 1, 1)
	light.OutlineTransparency = 0.2
	light.Parent = player:WaitForChild("PlayerGui")
	TweenService:Create(light, TweenInfo.new(0.35), { FillTransparency = 1, OutlineTransparency = 1 }):Play()
	Debris:AddItem(light, 0.4)
end
local function flash(color: Color3)
	local gui = Instance.new("ScreenGui")
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Name = "Flash"
	gui.DisplayOrder = 60
	gui.IgnoreGuiInset = true
	gui.ScreenInsets = Enum.ScreenInsets.None
	gui.ResetOnSpawn = false
	local frame = Instance.new("Frame")
	frame.Size = UDim2.fromScale(1, 1)
	frame.BorderSizePixel = 0
	frame.BackgroundColor3 = color
	frame.BackgroundTransparency = 0.7
	frame.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	TweenService:Create(frame, TweenInfo.new(0.35), { BackgroundTransparency = 1 }):Play()
	Debris:AddItem(gui, 0.4)
end
local function kick(zoom: number, shake: number)
	local strength = S.cfg.camera
	local camera = workspace.CurrentCamera
	-- Cutscenes own the camera, and some players get sick from movement.
	if strength == 0 or GuiService.ReducedMotionEnabled or not camera or camera.CameraType == Enum.CameraType.Scriptable then
		return
	end
	if zoom ~= 0 then
		local home: number = baseFov or camera.FieldOfView
		baseFov = home
		camera.FieldOfView = home + zoom * strength
		local back = TweenService:Create(
			camera,
			TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out),
			{ FieldOfView = home }
		)
		back.Completed:Once(function()
			baseFov = nil
		end)
		back:Play()
	end
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if shake > 0 and humanoid then
		offset += 1
		local mine = offset
		task.spawn(function()
			local start = humanoid.CameraOffset
			for step = 1, 8 do
				if offset ~= mine or not humanoid.Parent then
					return
				end
				local left = shake * strength * (1 - step / 8)
				humanoid.CameraOffset = start
					+ Vector3.new(math.sin(step * 9.7) * left, math.cos(step * 7.3) * left, 0)
				task.wait(0.03)
			end
			humanoid.CameraOffset = start
		end)
	end
end

local streak, lastCollect = 0, 0
function S:Cue(name: string, at: Vector3?, text: string?, part: Instance?)
	local look = S.rules.cues[name]
	if not look then
		return
	end
	local lift = 0
	if name == "collect" or name == "step" or name == "gate" then
		local now = os.clock()
		streak = if now - lastCollect < 1.6 then streak + 1 else 1
		lastCollect = now
		lift = S.rules.climb(streak)
	end
	-- A sound made for this game takes the place of the notes.
	local own = S.systems["audio/scape"]
	if not (own and own:Answer(name, at)) then
		for _, n in look.notes do
			play(S.rules.tone, S.rules.speed(n[1] + lift), n[3] * S.cfg.effects, n[2])
		end
		if look.extra then
			play(S.rules[look.extra], look.speed or 1, 0.5 * S.cfg.effects)
		end
	end
	-- Without a colour of its own a moment takes the one of the game.
	local color = if look.color == "" then S.style.colors.accent else Color3.fromHex(look.color)
	if at and look.burst > 0 then
		burst(at, color, look.burst)
	end
	-- Nobody plays yet while the title stands, words in the world would hang behind it.
	if at and text and player:GetAttribute("RisebrickTitle") ~= true and not drowned(text) then
		float(at, text, color, look.warns == true)
	end
	if part then
		glow(part, color)
	end
	if look.flash then
		flash(Color3.fromHex(look.flash))
	end
	kick(look.zoom, look.shake)
	heat = S.rules.warm(heat, look.heat)
	S.Played:Fire(name, text)
end
-- One note, for things that sound under the feet.
function S:Note(halfTones: number, volume: number)
	local low = if S.cfg.voice == "dread" then -12 else 0
	play(S.rules.tone, S.rules.speed(halfTones + low), volume * S.cfg.effects)
end
-- Something is pressed at a place: a key, a plate, a tile. Fast presses never
-- cut each other off, and no two of them sound exactly the same.
-- `kind` is click or soft, `body` thud, splash or bell, `note` half tones above.
local spots: { { part: Part, sound: Sound } } = {}
local turn = 0
local vary = Random.new()
local function sound3d(id: string, speed: number, volume: number, at: Vector3)
	if volume <= 0.01 then
		return
	end
	if #spots < 18 then
		local part = Instance.new("Part")
		part.Name = "PressSound"
		part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
		part.Transparency, part.Size = 1, Vector3.new(0.1, 0.1, 0.1)
		part.Parent = workspace
		local sound = Instance.new("Sound")
		sound.RollOffMinDistance, sound.RollOffMaxDistance = 26, 130
		sound.Parent = part
		table.insert(spots, { part = part, sound = sound })
	end
	turn = turn % 18 + 1
	local one = spots[math.min(turn, #spots)]
	one.part.Position = at
	if one.sound.SoundId ~= id then
		one.sound.SoundId = id
	end
	one.sound.PlaybackSpeed, one.sound.Volume = speed, volume
	one.sound.TimePosition = 0
	one.sound:Play()
end
-- One note from a place, for somebody who hums or a thing that rings far away.
function S:Tone(halfTones: number, volume: number, at: Vector3)
	sound3d(S.rules.tone, S.rules.speed(halfTones), volume * S.cfg.effects, at)
end
function S:Press(at: Vector3, options: any)
	local loud = (options.volume or 0.5) * S.cfg.effects
	local a = vary:NextNumber(0.94, 1.07)
	local pitch = (options.pitch or 1) * a
	sound3d("rbxassetid://" .. string.format("%.0f", S.rules.presses[options.kind or "click"]), pitch, loud, at)
	if options.body == "thud" then
		sound3d(S.rules.thud, pitch * 1.5, loud * 0.35, at)
	elseif options.body == "splash" then
		sound3d(S.rules.splash, pitch * 2.4, loud * 0.22, at)
	end
	if options.note or options.body == "bell" then
		sound3d(S.rules.tone, S.rules.speed((options.note or 0) + (if options.body == "bell" then 12 else 0)) * a, loud * 0.4, at)
	end
end
-- Widens the view by some degrees, for speed.
local plain: number? = nil
function S:Widen(degrees: number)
	local camera = workspace.CurrentCamera
	if S.cfg.camera == 0 or baseFov or not camera or camera.CameraType == Enum.CameraType.Scriptable then
		return
	end
	local home: number = plain or camera.FieldOfView
	plain = home
	camera.FieldOfView = home + degrees * S.cfg.camera
end
function S:Mood(name: string)
	assert(S.rules.moods[name], "Unknown mood " .. name)
	S.mood = name
end
function S:Heat(amount: number?): number
	if amount then
		heat = S.rules.warm(heat, amount)
	end
	return heat
end

-- Sounds of the interface are fetched early, so the first click is not late.
local ready: { [string]: Sound } = {}
local function fetch()
	local list = {}
	for kind, say in S.voice do
		for part, id in { say.id, say.more } do
			local sound = Instance.new("Sound")
			sound.Name = "Voice_" .. kind .. part
			sound.SoundId = "rbxassetid://" .. id
			sound.Parent = SoundService
			ready[kind .. part] = sound
			table.insert(list, sound)
		end
	end
	pcall(function()
		game:GetService("ContentProvider"):PreloadAsync(list :: any)
	end)
end
function S:Say(kind: string)
	local say = S.voice[kind]
	if say and ready[kind .. 1] and ready[kind .. 1].IsLoaded then
		play(ready[kind .. 1].SoundId, say.speed, say.volume * S.cfg.effects)
		if say.more and ready[kind .. 2].IsLoaded then
			play(ready[kind .. 2].SoundId, 1, 0.6 * say.volume * S.cfg.effects, 0.12)
		end
	else
		-- Dark games answer an octave lower.
		local low = if S.cfg.voice == "dread" then -12 else 0
		for _, n in S.rules.spare[kind] or {} do
			play(S.rules.tone, S.rules.speed(n[1] + low), n[3] * S.cfg.effects, n[2])
		end
	end
	S.Said:Fire(kind)
end
-- Buttons in the style of the game move and call by themselves. Buttons that
-- come from elsewhere get the same answer here.
local function answer(button: Instance)
	if not button:IsA("GuiButton") then
		return
	end
	local function scale(to: number, from: number?)
		if button:GetAttribute("Styled") then
			return
		end
		local node = button:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
		node.Parent = button
		node.Scale = from or node.Scale
		TweenService:Create(node, TweenInfo.new(if from then 0.2 else 0.08), { Scale = to }):Play()
	end
	button.MouseEnter:Connect(function()
		scale(1.04)
	end)
	button.MouseLeave:Connect(function()
		scale(1)
	end)
	button.Activated:Connect(function()
		if not button:GetAttribute("Styled") then
			S:Say("press")
			scale(1, 0.94)
		end
	end)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["fx/feel"]
	S.systems = ctx.systems
	S.style = ctx.systems["ui/style"]
	S.mood = cfg.mood
	S.voice = S.rules.voices[cfg.voice]
	S.Played = ctx.shared["core/signal"].new()
	S.Said = ctx.shared["core/signal"].new()
	task.spawn(fetch)
	S.style.Acted.Event:Connect(function(kind)
		if kind ~= "none" then
			S:Say(kind)
		end
	end)
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "cue" then
			S:Cue(data.name, data.at, data.text, data.part)
		end
	end)
	local gui = player:WaitForChild("PlayerGui")
	gui.DescendantAdded:Connect(answer)
	for _, node in gui:GetDescendants() do
		answer(node)
	end
	local function alive(character: Model)
		local humanoid = character:WaitForChild("Humanoid", 10)
		if not humanoid or not humanoid:IsA("Humanoid") then
			return
		end
		local before = humanoid.Health
		humanoid.HealthChanged:Connect(function(now)
			if now < before - 0.5 then
				S:Cue("hurt")
			end
			before = now
		end)
	end
	player.CharacterAdded:Connect(alive)
	if player.Character then
		task.spawn(alive, player.Character)
	end
end

function S:Start()
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local bar = 0
	local last = os.clock()
	while true do
		-- A running clock or the last seconds of a round keep the pressure up.
		local left = root:GetAttribute("RoundTimeLeft")
		local floor = if player:GetAttribute("RunStart") ~= nil
			then 0.5
			elseif type(left) == "number" and left > 0 and left < 20 then 0.75
			else 0
		local now = os.clock()
		heat = S.rules.cool(heat, now - last, floor)
		last = now
		local beat = 60 / S.rules.moods[S.mood].bpm
		-- A place with a sound of its own needs no notes behind it.
		local own = S.systems["audio/scape"]
		if S.cfg.music > 0 and not (own and own:Grounded()) and player:GetAttribute("Quiet") ~= true then
			for _, n in S.rules.bar(S.mood, bar, heat) do
				play(S.rules.tone, S.rules.speed(n.semitone), n.gain * S.cfg.music, n.beat * beat)
			end
		end
		bar += 1
		task.wait(beat * 4)
	end
end
return S
