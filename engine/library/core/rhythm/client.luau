--!strict
-- The lanes: notes come down, keys, fingers or a controller hit them on the line.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local K = Enum.KeyCode
local keys: { [number]: { { Enum.KeyCode } } } = {
	[2] = { { K.F, K.Left, K.DPadLeft, K.ButtonX }, { K.J, K.Right, K.DPadRight, K.ButtonB } },
	[3] = { { K.F, K.Left, K.DPadLeft, K.ButtonX }, { K.Space, K.Down, K.DPadDown, K.ButtonA }, { K.J, K.Right, K.DPadRight, K.ButtonB } },
	[4] = { { K.D, K.Left, K.DPadLeft, K.ButtonX }, { K.F, K.Down, K.DPadDown, K.ButtonA }, { K.J, K.Up, K.DPadUp, K.ButtonY }, { K.K, K.Right, K.DPadRight, K.ButtonB } },
	[5] = { { K.D, K.DPadLeft }, { K.F, K.DPadDown }, { K.Space, K.ButtonA }, { K.J, K.ButtonX }, { K.K, K.ButtonB } },
	[6] = { { K.S, K.DPadLeft }, { K.D, K.DPadDown }, { K.F, K.DPadRight }, { K.J, K.ButtonX }, { K.K, K.ButtonA }, { K.L, K.ButtonB } },
}
local line = 0.8
local play: any = nil
local gui: ScreenGui? = nil
local function close()
	if gui then
		gui:Destroy()
		gui = nil
	end
	if play and play.sound then
		play.sound:Destroy()
	end
	play = nil
end
local function word(kind: number)
	local p = play
	local label: TextLabel = p.word
	label.Text = S.style:Words(S.cfg.words[kind] or "")
	label.TextColor3 = ({ Color3.fromRGB(255, 214, 90), Color3.fromRGB(122, 214, 120), Color3.fromRGB(140, 190, 240), Color3.fromRGB(226, 104, 96) })[kind]
	S.style:Pop(label, 1.15)
	p.count.Text = if p.combo > 1 then `{S.cfg.combo} {p.combo}` else ""
end
--- Hits a lane now. Returns 1 perfect, 2 good, 3 late, or nil when no note was near.
function S:Press(lane: number): number?
	local p = play
	if not p then
		return nil
	end
	local now = workspace:GetServerTimeNow() - p.at
	local pad: GuiObject = p.pads[lane]
	S.style:Pop(pad, 0.94)
	local best, far: number = nil :: any, math.huge
	for _, one in p.open do
		if one.note.lane == lane and math.abs(one.note.at - now) < far then
			best, far = one, math.abs(one.note.at - now)
		end
	end
	local kind = if best then S.rules.judge(best.note.at - now, S.cfg) else nil
	if not kind then
		return nil
	end
	table.remove(p.open, table.find(p.open, best))
	best.node:Destroy()
	p.score += S.rules.worth(kind)
	p.combo += 1
	p.top = math.max(p.top, p.combo)
	word(kind)
	if S.feel then
		S.feel:Note(best.note.tone, S.cfg.volume * (if kind == 1 then 1 else 0.7))
	end
	return kind
end
local function build(song: any)
	local g = Instance.new("ScreenGui")
	g.Name = "Rhythm"
	g.ResetOnSpawn = false
	g.DisplayOrder = 30
	g.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	g.Parent = player:WaitForChild("PlayerGui")
	local camera = workspace.CurrentCamera
	local screen = if camera then camera.ViewportSize else Vector2.new(1280, 720)
	local touch = UserInputService.TouchEnabled
	local wide = math.min(screen.X * (if touch then 0.7 else 0.5), song.lanes * (if touch then 120 else 84))
	local board = Instance.new("Frame")
	board.Name = "Board"
	board.AnchorPoint = Vector2.new(0.5, 1)
	board.Position = UDim2.new(0.5, 0, 1, -6)
	board.Size = UDim2.new(0, wide, 0.88, 0)
	board.ClipsDescendants = true
	board.Parent = g
	S.style:Panel(board, "window")
	board.BackgroundTransparency = 0.15
	local bar = Instance.new("Frame")
	bar.Name = "Line"
	bar.BorderSizePixel = 0
	bar.BackgroundColor3 = S.style.colors.accent
	bar.AnchorPoint = Vector2.new(0, 0.5)
	bar.Size = UDim2.new(1, 0, 0, 4)
	bar.Position = UDim2.fromScale(0, line)
	bar.ZIndex = 3
	bar.Parent = board
	local pads = {}
	for lane = 1, song.lanes do
		-- The whole lane can be touched, the plate at the bottom shows its key.
		local pad = Instance.new("TextButton")
		pad.Name = "Lane" .. lane
		pad.AutoButtonColor = false
		pad.BackgroundColor3 = S.style:Tile(lane)
		pad.BackgroundTransparency = 0.82
		pad.BorderSizePixel = 0
		pad.Size = UDim2.new(1 / song.lanes, -4, 1, 0)
		pad.Position = UDim2.new((lane - 1) / song.lanes, 2, 0, 0)
		pad.Text = ""
		pad:SetAttribute("Act", "none")
		pad.Parent = board
		pad.InputBegan:Connect(function(input: InputObject)
			if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
				S:Press(lane)
			end
		end)
		if not touch then
			local hint = Instance.new("TextLabel")
			hint.Name = "Key"
			hint.BackgroundTransparency = 1
			hint.Size = UDim2.new(1, 0, 0, 24)
			hint.Position = UDim2.new(0, 0, 1, -30)
			hint.Text = keys[song.lanes][lane][1].Name
			hint.TextSize = 18
			hint.ZIndex = 4
			hint.Parent = pad
			S.style:Text(hint, "title")
		end
		pads[lane] = pad
	end
	local function label(name: string, size: number, y: number): TextLabel
		local one = Instance.new("TextLabel")
		one.Name = name
		one.BackgroundTransparency = 1
		one.Size = UDim2.new(1, 0, 0, size + 8)
		one.AnchorPoint = Vector2.new(0, 0.5)
		one.Position = UDim2.fromScale(0, y)
		one.TextSize = size
		one.Text = ""
		one.ZIndex = 6
		one.Parent = board
		S.style:Loose(one, "title")
		return one
	end
	local others = Instance.new("TextLabel")
	others.Name = "Others"
	others.BackgroundTransparency = 1
	others.TextXAlignment = Enum.TextXAlignment.Left
	others.TextYAlignment = Enum.TextYAlignment.Top
	others.Size = UDim2.new(0.5, -wide / 2 - 20, 0, 90)
	others.Position = UDim2.fromOffset(12, 160)
	others.Text = ""
	others.TextSize = 14
	others.Parent = g
	S.style:Loose(others, "body")
	local stop = Instance.new("TextButton")
	stop.Name = "Stop"
	stop.AnchorPoint = Vector2.new(1, 0)
	stop.Position = UDim2.new(1, -12, 0, 90)
	stop.Size = UDim2.fromOffset(78, 32)
	stop.Text = S.style:Words(S.cfg.stop)
	stop.TextSize = 14
	stop.Parent = g
	S.style:Button(stop, false)
	stop.Activated:Connect(function()
		S.net:Request("song", { act = "stop", score = 0, combo = 0 })
		close()
	end)
	gui = g
	return board, pads, label("Word", 30, 0.42), label("Combo", 18, 0.52), others
end
local function begin(key: string, at: number)
	close()
	local song = nil
	for _, one in S.cfg.songs do
		song = if one.key == key then one else song
	end
	local notes, long = S.rules.chart(song)
	local board, pads, label, count, others = build(song)
	play = { song = song, notes = notes, long = long, at = at, board = board, pads = pads, word = label, count = count, others = others, live = {}, open = {}, next = 1, score = 0, combo = 0, top = 0, told = 0, beat = 0, sent = false, sound = nil }
	label.Text = S.style:Words(S.cfg.ready)
	if song.sound ~= "" then
		local sound = Instance.new("Sound")
		sound.SoundId = song.sound
		sound.Volume = S.cfg.volume
		sound.Parent = game:GetService("SoundService")
		play.sound = sound
	end
end
local function step()
	local p = play
	if not p then
		return
	end
	local now = workspace:GetServerTimeNow() - p.at
	if p.sound and not p.sound.IsPlaying and now >= -p.song.offset and now < p.long then
		p.sound.TimePosition = now + p.song.offset
		p.sound:Play()
	end
	local beat = 60 / p.song.bpm
	if now >= p.beat * beat and now < p.long then
		if p.beat == 0 then
			p.word.Text = ""
		end
		-- A soft beat below, a stronger one on the first of four.
		if S.feel and p.song.sound == "" then
			S.feel:Note(if p.beat % 4 == 0 then -12 else -5, S.cfg.volume * 0.3)
		end
		p.beat += 1
	end
	while p.next <= #p.notes and p.notes[p.next].at - now < S.cfg.speed do
		local note = p.notes[p.next]
		local node = Instance.new("Frame")
		node.Name = "Note"
		node.AnchorPoint = Vector2.new(0.5, 0.5)
		node.Size = UDim2.new(1 / p.song.lanes, -14, 0, 20)
		node.BackgroundColor3 = S.style:Tile(note.lane)
		node.BorderSizePixel = 0
		node.ZIndex = 5
		node.Parent = p.board
		S.style:Round(node)
		table.insert(p.open, { note = note, node = node })
		p.next += 1
	end
	for i = #p.open, 1, -1 do
		local one = p.open[i]
		if now - one.note.at > S.cfg.late then
			one.node:Destroy()
			table.remove(p.open, i)
			p.combo = 0
			word(4)
		else
			one.node.Position = UDim2.fromScale((one.note.lane - 0.5) / p.song.lanes, S.rules.run(one.note.at, now, S.cfg.speed) * line)
		end
	end
	if now - p.told > 1 and now < p.long - 0.5 and now > 0 then
		p.told = now
		S.net:Request("song", { act = "live", score = p.score, combo = p.top })
	end
	if now >= p.long and not p.sent then
		p.sent = true
		S.net:Request("song", { act = "end", score = p.score, combo = p.top })
		S.Last = { score = p.score, combo = p.top, notes = #p.notes }
		close()
	end
end
--- How it stands: {score, combo, notes} or nil.
function S:State(): any
	return if play then { score = play.score, combo = play.combo, notes = play.notes, at = play.at } else nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/rhythm"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "song" then
			begin(d.key, d.at)
		elseif topic == "songstop" then
			close()
		elseif topic == "songlive" and play then
			play.live[d.name] = d.share
			local rows = {}
			for name, share in play.live do
				table.insert(rows, `{name} {math.floor(share * 100)}%`)
			end
			table.sort(rows)
			play.others.Text = table.concat(rows, "\n")
		end
	end)
end
function S:Start()
	UserInputService.InputBegan:Connect(function(input: InputObject)
		local p = play
		if not p then
			return
		end
		for lane, list in keys[p.song.lanes] do
			if table.find(list, input.KeyCode) then
				S:Press(lane)
			end
		end
	end)
	RunService.RenderStepped:Connect(step)
end
return S
