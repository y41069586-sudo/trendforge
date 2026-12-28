--!strict
-- Plays the sounds of this world from where they come: the ground of a place, steps
-- on the floor under the feet, doors, things, danger. What is not uploaded yet
-- stays silent and leaves its place to the notes of fx/feel.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
local voices = 0
local ground: { key: string, sound: Sound }? = nil
local danger: { [string]: { sound: Sound, part: BasePart } } = {}
local quiet = 0
local walked: { [Model]: { at: Vector3, far: number, n: number } } = {}

function S:Has(key: string): boolean
	return key ~= "" and S.baked:Sound(key) ~= nil
end
local function new(key: string, parent: Instance, loud: number, reach: number?): Sound
	local sound = Instance.new("Sound")
	sound.Name = "Scape_" .. key
	sound.SoundId = S.baked:Sound(key) :: string
	sound.Volume = loud
	if reach then
		sound.RollOffMode = Enum.RollOffMode.InverseTapered
		sound.RollOffMinDistance, sound.RollOffMaxDistance = math.min(10, reach / 4), reach
	end
	sound.Parent = parent
	return sound
end
function S:Grounded(): boolean
	return ground ~= nil
end
-- One sound, from a place or from everywhere. False when it is not there yet.
function S:Play(key: string, at: Vector3?, loud: number?, reach: number?, speed: number?): boolean
	if not S:Has(key) then
		return false
	end
	if voices >= 24 then
		return true
	end
	voices += 1
	local holder: Instance = SoundService
	if at then
		local part = Instance.new("Part")
		part.Name = "ScapeAt"
		part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
		part.Transparency, part.Size, part.Position = 1, Vector3.new(0.1, 0.1, 0.1), at
		part.Parent = workspace
		holder = part
	end
	local sound = new(key, holder, loud or 0.5, if at then reach or 90 else nil)
	sound.PlaybackSpeed = speed or 1
	local over = false
	local function done()
		if over then
			return
		end
		over = true
		voices -= 1
		if at then
			holder:Destroy()
		else
			sound:Destroy()
		end
	end
	sound.Ended:Once(done)
	task.delay(20, done)
	sound:Play()
	return true
end
-- Asked by fx/feel before it plays its notes.
function S:Answer(cue: string, at: Vector3?): boolean
	for _, row in S.cfg.cues do
		if row.cue == cue then
			return S:Play(row.key, at, row.loud)
		end
	end
	return false
end
-- Asked by fx/dread in every step: how close, from where, hunted or not. True when
-- this game has a sound of its own for it.
function S:Danger(where: Vector3, dread: number, hunted: boolean): boolean
	if not (S:Has(S.cfg.near) or S:Has(S.cfg.far)) then
		return false
	end
	local far, near = S.rules.danger(dread, hunted)
	for name, loud in { far = far, near = near } :: { [string]: number } do
		local key = S.cfg[name]
		local one: { part: BasePart, sound: Sound }? = danger[name]
		if not one and loud > 0.02 and S:Has(key) then
			local part = Instance.new("Part")
			part.Name = "Danger_" .. name
			part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
			part.Transparency, part.Size = 1, Vector3.one
			part.Parent = workspace
			one = { part = part :: BasePart, sound = new(key, part, 0, 200) }
			one.sound.Looped = true
			one.sound:Play()
			danger[name] = one
		end
		if one then
			one.part.Position = where
			one.sound.Volume += (loud - one.sound.Volume) * 0.12
		end
	end
	if hunted and not S.hunted and S.cfg.hush > 0 then
		quiet = os.clock() + S.cfg.hush
	end
	S.hunted = hunted
	return S:Has(S.cfg.near)
end
local function listen()
	local place = player:GetAttribute("Place")
	local row = S.rules.ground(S.cfg.grounds, if type(place) == "string" then place else "")
	local key = if row and S:Has(row.key) then row.key else nil
	if (ground and ground.key) ~= key then
		if ground then
			local old = ground.sound
			TweenService:Create(old, TweenInfo.new(1.6), { Volume = 0 }):Play()
			task.delay(1.7, function()
				old:Destroy()
			end)
			ground = nil
		end
		if key then
			local sound = new(key, SoundService, 0)
			sound.Looped = true
			sound:Play()
			ground = { key = key, sound = sound }
		end
	end
	if ground and row then
		local want = if os.clock() < quiet then 0 else row.loud
		-- Falls silent at once and comes back slowly.
		ground.sound.Volume += (want - ground.sound.Volume) * (if want == 0 then 0.6 else 0.12)
	end
end
local function walk()
	local own = player.Character
	for _, p in Players:GetPlayers() do
		local character = p.Character
		local human = character and character:FindFirstChildOfClass("Humanoid")
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not character or not human or not root or not root:IsA("BasePart") then
			continue
		end
		local row = S.rules.step(S.cfg.steps, human.FloorMaterial.Name)
		local has = row ~= nil and S:Has(row.key)
		local running = root:FindFirstChild("Running")
		if running and running:IsA("Sound") then
			running.Volume = if has then 0 else 0.65
		end
		local one = walked[character]
		if not one then
			one = { at = root.Position, far = 0, n = 0 }
			walked[character] = one
		end
		local flat = (root.Position - one.at) * Vector3.new(1, 0, 1)
		one.at = root.Position
		-- Whoever was carried or put somewhere did not walk there.
		if not has or human.FloorMaterial == Enum.Material.Air or flat.Magnitude > 12 then
			one.far = 0
			continue
		end
		one.far += flat.Magnitude
		if one.far >= S.cfg.stride then
			one.far %= S.cfg.stride
			one.n += 1
			local loud = row.loud * (if character == own then 1 else 0.7)
			S:Play(row.key, root.Position - Vector3.new(0, 2.5, 0), loud, 60, S.rules.vary(one.n))
		end
	end
	for character in walked do
		if not character.Parent then
			walked[character] = nil
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg, S.hunted = cfg, false
	S.rules = ctx.shared["audio/scape"]
	S.baked = ctx.systems["core/baked"]
	S.net = ctx.systems["core/net"]
end
function S:Start()
	S.net.Message:Connect(function(topic, data)
		if topic == "scape" then
			S:Play(data.key, data.at, data.loud, data.reach)
		end
	end)
	local function hum(part: Instance)
		if part:IsA("BasePart") and part.Name:sub(1, 4) == "Hum_" then
			local key = part:GetAttribute("Key")
			if type(key) == "string" and S:Has(key) then
				local sound = new(key, part, part:GetAttribute("Loud") :: number, part:GetAttribute("Reach") :: number)
				sound.Looped = true
				sound:Play()
			end
		end
	end
	for _, part in workspace:GetChildren() do
		hum(part)
	end
	workspace.ChildAdded:Connect(hum)
	local passed = 0
	RunService.Heartbeat:Connect(function(dt)
		passed += dt
		if passed < 0.1 then
			return
		end
		passed = 0
		listen()
		walk()
	end)
end
return S
