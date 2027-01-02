--!strict
-- The screen side of a story: papers to read, a keypad, a thread that leads on
-- when somebody is stuck, being held, and the last page.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
local open: ScreenGui? = nil
local readAt: Vector3? = nil
local notes: { any } = {}
local thread: { Part } = {}
local folder: Folder
local tally: any = {}

local function here(): Vector3?
	local body = player.Character and player.Character.PrimaryPart
	return body and body.Position
end
local function screen(name: string, order: number): ScreenGui
	local gui = Instance.new("ScreenGui")
	gui.Name = name
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.DisplayOrder = order
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	return gui
end
local function text(parent: Instance, name: string, role: string, size: number, at: UDim2, box: UDim2): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Position, l.Size = at, box
	l.TextWrapped = true
	l.Text = ""
	S.style:Text(l, role)
	l.TextSize = size
	l.Parent = parent
	return l
end
local function button(parent: Instance, name: string, words: string, at: UDim2, box: UDim2, main: boolean, fn: () -> ()): TextButton
	local b = Instance.new("TextButton")
	b.Name = name
	b.Position, b.Size = at, box
	b.Text = words
	b.TextSize = 20
	S.style:Button(b, main)
	b.Parent = parent
	b.Activated:Connect(function()
		fn()
	end)
	return b
end
function S:Close()
	if open then
		open:Destroy()
		open, readAt = nil, nil
	end
end
-- A sheet of paper. In first person the mouse is caught, a modal button frees it.
local function sheet(name: string, wide: number, high: number): Frame
	S:Close()
	local gui = screen(name, 24)
	open = gui
	local page = Instance.new("Frame")
	page.Name = "Page"
	page.AnchorPoint = Vector2.new(0.5, 0.5)
	page.Position = UDim2.fromScale(0.5, 0.5)
	page.Size = UDim2.fromOffset(wide, high)
	page.BackgroundColor3 = Color3.fromHex(S.cfg.paper)
	page.BorderSizePixel = 0
	page.Parent = gui
	local fit = Instance.new("UISizeConstraint")
	fit.MaxSize = Vector2.new(wide, high)
	fit.Parent = page
	return page
end
function S:Read(title: string, words: string)
	local page = sheet("Note", 420, 300)
	local ink = Color3.fromHex(S.cfg.ink)
	local head = text(page, "Title", "title", 22, UDim2.fromOffset(24, 18), UDim2.new(1, -48, 0, 28))
	local bodyText = text(page, "Text", "body", 18, UDim2.fromOffset(24, 54), UDim2.new(1, -48, 1, -124))
	for _, l in { head, bodyText } do
		l.TextColor3 = ink
		l.TextStrokeTransparency = 1
		l.TextXAlignment = Enum.TextXAlignment.Left
		l.TextYAlignment = Enum.TextYAlignment.Top
	end
	head.Text, bodyText.Text = title, words
	local shut = button(page, "Shut", S.style:Words("Put away"), UDim2.new(0.5, -80, 1, -58), UDim2.fromOffset(160, 44), true, function()
		S:Close()
	end)
	shut.Modal = true
	readAt = here();
	(open :: ScreenGui).Parent = player:WaitForChild("PlayerGui")
	S.feel:Cue("tick")
end
function S:Keypad(digits: number, order: string)
	local page = sheet("Keypad", 300, 420)
	S.style:Panel(page, "main")
	local shown = text(page, "Code", "value", 34, UDim2.fromOffset(16, 12), UDim2.new(1, -32, 0, 44))
	local help = text(page, "Order", "soft", 15, UDim2.fromOffset(16, 56), UDim2.new(1, -32, 0, 38))
	help.Text = order
	-- Below stands what the group has found so far.
	local known = text(page, "Known", "soft", 14, UDim2.new(0, 16, 1, -46), UDim2.new(1, -110, 0, 38))
	local list = {}
	for _, n in notes do
		table.insert(list, n)
	end
	known.Text = table.concat(list, "  ")
	known.TextXAlignment = Enum.TextXAlignment.Left
	local code = ""
	local function draw()
		shown.Text = code .. string.rep("_", digits - #code)
	end
	draw()
	for i = 1, 9 do
		local col, row = (i - 1) % 3, (i - 1) // 3
		button(page, "Key" .. i, tostring(i), UDim2.fromOffset(21 + col * 88, 102 + row * 88), UDim2.fromOffset(82, 82), false, function()
			if #code >= digits then
				return
			end
			code ..= tostring(i)
			draw()
			S.feel:Cue("tick")
			if #code < digits then
				return
			end
			S.net:Ask("story-code", { code = code }, function(ok)
				if ok then
					S.style:Act("claim", page)
					S:Close()
				elseif page.Parent then
					S.feel:Cue("deny")
					S.style:Shake(page)
					code = ""
					draw()
				end
			end)
		end)
	end
	local shut = button(page, "Shut", "Close", UDim2.new(1, -92, 1, -50), UDim2.fromOffset(80, 40), false, function()
		S:Close()
	end)
	shut.Modal = true;
	(open :: ScreenGui).Parent = player:WaitForChild("PlayerGui")
end
-- The last page: thanks, time, what was found, and who lived in it.
function S:Final(d: any)
	S:Close()
	local gui = screen("TheEnd", 70)
	gui.IgnoreGuiInset = true
	gui:SetAttribute("InScenes", true)
	local back = Instance.new("Frame")
	back.Name = "Back"
	back.Size = UDim2.fromScale(1, 1)
	back.BackgroundColor3 = S.loading.back
	back.BackgroundTransparency = 1
	back.BorderSizePixel = 0
	back.Parent = gui
	local function line(name: string, role: string, size: number, y: number, high: number, words: string)
		local l = text(back, name, role, size, UDim2.fromScale(0.1, y), UDim2.fromScale(0.8, high))
		S.style:Loose(l, role)
		l.TextScaled = true
		local cap = Instance.new("UITextSizeConstraint")
		cap.MaxTextSize, cap.MinTextSize = size, 12
		cap.Parent = l
		l.Text = words
		l.TextTransparency = 1
		TweenService:Create(l, TweenInfo.new(1.4, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 0, false, 0.4 + y * 2.2), { TextTransparency = 0 }):Play()
	end
	TweenService:Create(back, TweenInfo.new(1.2), { BackgroundTransparency = 0 }):Play()
	line("Title", "title", 56, 0.14, 0.14, S.style:Words(d.title))
	line("Text", "body", 22, 0.3, 0.12, d.text)
	line("Time", "value", 24, 0.46, 0.07, if d.total > 0 then `Time {d.time}     Found {d.found} of {d.total}` else `Time {d.time}`)
	line("Credits", "soft", 18, 0.58, 0.28, table.concat(d.credits, "\n"))
	gui.Parent = player:WaitForChild("PlayerGui")
	open = gui
	S.feel:Cue("finish")
end

local function marks()
	local gui = screen("Strikes", 5)
	gui.Enabled = false
	local row = Instance.new("Frame")
	row.Name = "Row"
	row.AnchorPoint = Vector2.new(1, 0)
	row.Position = UDim2.new(1, -16, 0, 60)
	row.Size = UDim2.fromOffset(S.cfg.strikes * 30, 26)
	row.BackgroundTransparency = 1
	row.Parent = gui
	local list = {}
	for i = 1, S.cfg.strikes do
		local f = Instance.new("Frame")
		f.Name = "Mark" .. i
		f.Position, f.Size = UDim2.fromOffset((i - 1) * 30, 0), UDim2.fromOffset(22, 22)
		f.Rotation = 45
		f.BorderSizePixel = 0
		f.Parent = row
		list[i] = f
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	tally = { gui = gui, marks = list, till = 0 }
end
local function struck()
	local n = (player:GetAttribute("Strikes") :: number?) or 0
	for i, f in tally.marks do
		f.BackgroundColor3 = if i <= n then S.loading.line else S.style.colors.ink
		f.BackgroundTransparency = if i <= n then 0 else 0.75
	end
	tally.till = os.clock() + 6
	tally.gui.Enabled = n > 0
end
local function holding(): ScreenGui
	local gui = screen("Held", 12)
	gui.IgnoreGuiInset = true
	gui.Enabled = false
	local dark = Instance.new("Frame")
	dark.Name = "Dark"
	dark.Size = UDim2.fromScale(1, 1)
	dark.BackgroundColor3 = Color3.new(0, 0, 0)
	dark.BackgroundTransparency = 0.35
	dark.BorderSizePixel = 0
	dark.Parent = gui
	local l = text(gui, "Text", "title", 26, UDim2.fromScale(0.15, 0.4), UDim2.fromScale(0.7, 0.16))
	S.style:Loose(l, "title")
	l.Text = S.cfg.heldText
	gui.Parent = player:WaitForChild("PlayerGui")
	return gui
end
-- A thread on the floor from the player to where it goes on.
local function lead(way: { Vector3 })
	local root = player.Character and player.Character.PrimaryPart
	local from = if root then root.Position else nil
	local n = 0
	if from and #way > 0 then
		local y = way[1].Y + 0.14
		local before = Vector3.new(from.X, y, from.Z)
		for _, at in way do
			local to = Vector3.new(at.X, y, at.Z)
			local gap = to - before
			if gap.Magnitude > 0.4 and n < 40 then
				n += 1
				local part = thread[n]
				if not part then
					part = Instance.new("Part")
					part.Name = "Thread"
					part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
					part.CastShadow = false
					part.Material = Enum.Material.Fabric
					part.Color = S.loading.line
					part.Parent = folder
					thread[n] = part
				end
				-- Scraps with gaps between them, no line that glows.
				part.Size = Vector3.new(0.16, 0.05, math.min(0.9, gap.Magnitude))
				part.CFrame = CFrame.lookAt(before + gap / 2, to) * CFrame.Angles(0, math.sin(n * 2.4) * 0.6, 0)
			end
			before = to
		end
	end
	for i, part in thread do
		part.Transparency = if i <= n then 0.15 else 1
	end
end
local function eyes()
	local first = S.cfg.view == "first" and player:GetAttribute("InStory") ~= nil
	player.CameraMode = if first then Enum.CameraMode.LockFirstPerson else Enum.CameraMode.Classic
end
-- The eyes shut for a moment while everybody is brought somewhere else.
local function blink(seconds: number)
	local gui = Instance.new("ScreenGui")
	gui.Name = "StoryBlink"
	gui.IgnoreGuiInset, gui.ResetOnSpawn, gui.DisplayOrder = true, false, 90
	local dark = Instance.new("Frame")
	dark.Size = UDim2.fromScale(1, 1)
	dark.BorderSizePixel, dark.BackgroundColor3, dark.BackgroundTransparency = 0, Color3.new(), 1
	dark.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	TweenService:Create(dark, TweenInfo.new(0.35), { BackgroundTransparency = 0 }):Play()
	task.delay(seconds, function()
		local lift = TweenService:Create(dark, TweenInfo.new(0.7), { BackgroundTransparency = 1 })
		lift:Play()
		lift.Completed:Wait()
		gui:Destroy()
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.loading = ctx.systems["ui/loading"]
	S.menu = ctx.systems["ui/menu"]
	S.notify = ctx.systems["ui/notify"]
	S.rules = ctx.shared["story/chapters"]
	folder = Instance.new("Folder")
	folder.Name = "StoryThread"
	folder.Parent = workspace
	S.net.Message:Connect(function(topic, d)
		if topic == "story-note" then
			if d.keep and not table.find(notes, d.text) then
				table.insert(notes, d.text)
			end
			if d.mine then
				S:Read(d.title, d.text)
			elseif S.notify then
				S.notify:Show(d.text, "info")
			end
		elseif topic == "story-code" then
			S:Keypad(d.digits, d.text)
		elseif topic == "story-way" then
			lead(d)
		elseif topic == "story-did" then
			S.feel:Press(d.at, { kind = "click", body = "thud", note = -7, volume = 0.9 })
		elseif topic == "story-blink" then
			blink(d.seconds)
		elseif topic == "story-end" then
			S:Final(d)
		end
	end)
end
function S:Start()
	marks()
	local bound = holding()
	player:GetAttributeChangedSignal("Strikes"):Connect(struck)
	-- First the face of who caught them, then the dark.
	local function tied()
		bound.Enabled = player:GetAttribute("Held") == true and player:GetAttribute("Gripping") ~= true and player:GetAttribute("Covered") ~= true
	end
	player:GetAttributeChangedSignal("Held"):Connect(tied)
	player:GetAttributeChangedSignal("Gripping"):Connect(tied)
	player:GetAttributeChangedSignal("Covered"):Connect(tied)
	player:GetAttributeChangedSignal("InStory"):Connect(function()
		table.clear(notes)
		if open and open.Name ~= "TheEnd" then
			S:Close()
		end
		eyes()
	end)
	-- The last page goes when the way home is covered.
	player:GetAttributeChangedSignal("Covered"):Connect(function()
		if player:GetAttribute("Covered") and open and open.Name == "TheEnd" then
			task.delay(0.6, function()
				S:Close()
			end)
		end
	end)
	player:GetAttributeChangedSignal("Watching"):Connect(function()
		if player:GetAttribute("Watching") and open and open.Name ~= "TheEnd" then
			S:Close()
		end
	end)
	local function ready()
		S.net:Request("story-ready", {})
	end
	if S.menu and player:GetAttribute("RisebrickTitle") ~= false then
		S.menu.Started:Connect(ready)
		if not S.menu.startScreen then
			ready()
		end
	else
		ready()
	end
	RunService.Heartbeat:Connect(function()
		if tally.gui.Enabled and os.clock() > tally.till then
			tally.gui.Enabled = false
		end
		local now = here()
		if S.rules.walked(if readAt and now then (now - readAt).Magnitude else nil) then
			S:Close()
		end
	end)
end
return S
