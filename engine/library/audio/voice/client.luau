--!strict
-- Lets characters speak: the text-to-speech of Roblox, sent through filters that
-- make a loudspeaker, a telephone or a whisper out of it, with subtitles. If no
-- voice arrives in time, soft tones follow the words and the subtitle stays.
local Players = game:GetService("Players")
local SoundService = game:GetService("SoundService")
local S = {} :: any
local queue: { any } = {}
local ready: { [string]: any } = {}
local fetched: { string } = {}
local ui: any = {}
-- Subtitles keep the same short lines on every screen.
local WIDE, SIZE = 480, 19
local busy = false
local serial = 0
local out: Instance?

local function wire(from: Instance, to: Instance, parent: Instance)
	local w = Instance.new("Wire")
	w.SourceInstance, w.TargetInstance = from, to
	w.Parent = parent
end
-- voice > filters > ear
local function chain(speaker: any, voice: AudioTextToSpeech)
	if not out then
		local ear = Instance.new("AudioDeviceOutput")
		ear.Name = "VoiceOut"
		ear.Player = Players.LocalPlayer
		ear.Parent = SoundService
		out = ear
	end
	local last: Instance = voice
	local function add(filter: Instance)
		filter.Parent = voice
		wire(last, filter, voice)
		last = filter
	end
	if speaker.sound ~= "plain" then
		local eq = Instance.new("AudioEqualizer")
		if speaker.sound == "whisper" then
			eq.LowGain, eq.MidGain, eq.HighGain = 6, -4, 3
		else
			-- A small speaker has no low notes and few high ones.
			eq.LowGain, eq.MidGain, eq.HighGain = -30, 6, if speaker.sound == "phone" then -24 else -14
			eq.MidRange = NumberRange.new(500, if speaker.sound == "phone" then 3000 else 4200)
		end
		add(eq)
		if speaker.sound ~= "whisper" then
			local dirt = Instance.new("AudioDistortion")
			dirt.Level = if speaker.sound == "phone" then 0.35 else 0.25
			add(dirt)
		end
	end
	if speaker.sound == "speaker" or speaker.sound == "whisper" then
		local hall = Instance.new("AudioReverb")
		hall.DecayTime = if speaker.sound == "whisper" then 4 else 1.8
		hall.WetLevel = if speaker.sound == "whisper" then -2 else -9
		add(hall)
	end
	wire(last, out :: Instance, voice)
end
local function fetch(line: any): any
	local key = line.who .. "\0" .. line.text
	local got = ready[key]
	if got then
		return got
	end
	local speaker = S.rules.find(S.cfg.speakers, line.who)
	local entry: any = { state = "loading" }
	ready[key] = entry
	table.insert(fetched, key)
	if #fetched > 14 then
		local old = ready[table.remove(fetched, 1) :: string]
		if old and old.voice and old ~= entry then
			old.voice:Destroy()
			old.state = "gone"
		end
		for k, v in ready do
			if v.state == "gone" then
				ready[k] = nil
			end
		end
	end
	if not S.cfg.spoken then
		entry.state = "failed"
		return entry
	end
	task.spawn(function()
		local ok, why = pcall(function()
			-- The checker of names does not know this one yet, Roblox does.
			local make: any = Instance.new
			local voice: AudioTextToSpeech = make("AudioTextToSpeech")
			voice.Name = "Voice_" .. line.who
			voice.Text = line.text
			voice.VoiceId = tostring(speaker.voice)
			voice.Pitch, voice.Speed = speaker.pitch, speaker.speed
			voice.Volume = speaker.volume
			voice.AutoLocalize = S.cfg.translate
			voice.Parent = SoundService
			entry.voice = voice
			chain(speaker, voice)
			assert(voice:LoadAsync() == Enum.AssetFetchStatus.Success, "not loaded")
		end)
		if entry.state ~= "gone" then
			entry.state = if ok then "ready" else "failed"
		end
		entry.why = why
	end)
	return entry
end
local function show(speaker: any, text: string)
	ui.name.Text = if speaker.name ~= "" then speaker.name .. ": " else ""
	ui.name.Visible = speaker.name ~= ""
	ui.text.Text = text
	ui.name.TextColor3 = Color3.fromHex(speaker.color)
	local camera = workspace.CurrentCamera
	local screen = if camera then camera.ViewportSize.X else 0
	local wide = if screen > 0 then math.min(WIDE, screen - 24) else WIDE
	local tall = S.rules.tall(text, wide - 28, SIZE)
	ui.text.Size = UDim2.new(1, 0, 0, tall)
	ui.plate.Size = UDim2.fromOffset(wide, tall + 14 + if ui.name.Visible then 20 else 0)
	ui.gui.Enabled = true
end
-- Nobody listens yet while the start screen stands there, and the words would
-- lie across its title.
local function titled(): boolean
	return Players.LocalPlayer:GetAttribute("RisebrickTitle") == true
end
local function speak(line: any)
	serial += 1
	local mine = serial
	local speaker = S.rules.find(S.cfg.speakers, line.who)
	if not speaker then
		return
	end
	local entry = fetch(line)
	local began = os.clock()
	while entry.state == "loading" and os.clock() - began < S.cfg.patience and mine == serial do
		task.wait()
	end
	if mine ~= serial then
		return
	end
	show(speaker, line.text)
	S.Speaking = line.who
	local seconds = S.rules.long(line.text, speaker.speed)
	if entry.state == "ready" then
		entry.voice.TimePosition = 0
		entry.voice:Play()
		if entry.voice.TimeLength > 0.2 then
			seconds = math.max(seconds * 0.6, entry.voice.TimeLength + 0.25)
		end
	elseif S.feel then
		task.spawn(function()
			local start = os.clock()
			for _, n in S.rules.murmur(line.text, speaker.pitch + 4) do
				local rest = n.at - (os.clock() - start)
				if rest > 0 then
					task.wait(rest)
				end
				if mine ~= serial or os.clock() - start > seconds then
					return
				end
				S.feel:Note(n.tone, 0.16 * speaker.volume)
			end
		end)
	end
	S.Spoken += 1
	local till = os.clock() + seconds
	while os.clock() < till and mine == serial do
		if titled() then
			-- The start screen came up in the middle of it, it is said again after it.
			ui.gui.Enabled = false
			table.insert(queue, 1, line)
			break
		end
		task.wait()
	end
	if entry.voice and entry.state == "ready" then
		entry.voice:Pause()
	end
end
local function work()
	if busy then
		return
	end
	busy = true
	task.spawn(function()
		while #queue > 0 do
			while titled() do
				task.wait(0.2)
			end
			local line = table.remove(queue, 1)
			if line then
				speak(line)
			end
		end
		ui.gui.Enabled = false
		S.Speaking = nil
		busy = false
	end)
end
function S:Say(who: string, text: string, now: boolean?)
	if now then
		serial += 1
	end
	S.rules.push(queue, { who = who, text = text }, now == true)
	work()
end
-- Whether this game has a speaker of that name.
function S:Knows(who: string): boolean
	return S.rules.find(S.cfg.speakers, who) ~= nil
end
function S:Hush()
	table.clear(queue)
	serial += 1
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Voice"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	-- Above scenes and loading screens, both let people speak.
	gui.DisplayOrder = 90
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	gui:SetAttribute("InScenes", true)
	local plate = Instance.new("Frame")
	plate.Name = "Line"
	plate.AnchorPoint = Vector2.new(0.5, 1)
	plate.Position = UDim2.fromScale(0.5, 0.9)
	plate.Size = UDim2.fromOffset(WIDE, 44)
	plate.BackgroundColor3 = Color3.new(0, 0, 0)
	plate.BackgroundTransparency = 0.45
	plate.BorderSizePixel = 0
	plate.Parent = gui
	local pad = Instance.new("UIPadding")
	pad.PaddingLeft, pad.PaddingRight = UDim.new(0, 14), UDim.new(0, 14)
	pad.PaddingTop, pad.PaddingBottom = UDim.new(0, 6), UDim.new(0, 8)
	pad.Parent = plate
	local list = Instance.new("UIListLayout")
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = plate
	local function label(name: string, order: number, size: number): TextLabel
		local l = Instance.new("TextLabel")
		l.Name = name
		l.LayoutOrder = order
		l.BackgroundTransparency = 1
		l.Size = UDim2.new(1, 0, 0, size + 5)
		l.TextWrapped = true
		l.Text = ""
		S.style:Text(l, "body")
		l.TextColor3 = Color3.fromRGB(240, 236, 228)
		l.TextSize = size
		l.Parent = plate
		return l
	end
	local name = label("Who", 1, 15)
	local text = label("Text", 2, SIZE)
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	ui = { gui = gui, plate = plate, name = name, text = text }
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["audio/voice"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.Spoken = 0
	build()
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "voice" then
			S:Say(data.who, data.text, data.now)
		elseif topic == "voice-hush" then
			S:Hush()
		elseif topic == "voice-ready" then
			for _, line in data do
				fetch(line)
				-- Four requests a second is what one device may ask for.
				task.wait(0.4)
			end
		end
	end)
end
return S
