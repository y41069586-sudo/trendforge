--!strict
-- Keys, switches and knobs of parts, light enough for a phone: a key is two parts,
-- a knob three. What they do is told by whoever makes them.
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local S = {} :: any
local all: { any } = {}
local over: any = nil
local testing = 0
local tip: any = nil
local ink = {
	pit = Color3.fromHex("14181b"),
	cap = Color3.fromHex("262c31"),
	line = Color3.fromHex("59656e"),
	white = Color3.fromHex("f2f5f6"),
	soft = Color3.fromHex("b9c4cb"),
	green = Color3.fromHex("4bea86"),
	amber = Color3.fromHex("ffb52e"),
	red = Color3.fromHex("ff4a3c"),
	cyan = Color3.fromHex("6fdcff"),
	metal = Color3.fromHex("cfd5d9"),
	grip = Color3.fromHex("eceae3"),
	guard = Color3.fromHex("d8382a"),
}
S.ink = ink

local function part(c: any, name: string, size: Vector3, at: CFrame, color: Color3, material: Enum.Material?, round: boolean?): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored, p.CanCollide, p.CanTouch, p.CanQuery, p.CastShadow = true, false, false, false, false
	if round then
		p.Shape = Enum.PartType.Cylinder
	end
	p.Size, p.CFrame = size, c.at * at
	p.Color, p.Material = color, material or Enum.Material.SmoothPlastic
	p.Parent = c.model
	return p
end
-- Letters on the front of a part, as sharp as somebody close to it needs.
local function print_(on: BasePart, wide: number, tall: number): Frame
	local gui = Instance.new("SurfaceGui")
	gui.Name = "Print"
	gui.Adornee, gui.Face = on, Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize
	gui.CanvasSize = Vector2.new(math.round(wide * 220), math.round(tall * 220))
	gui.LightInfluence, gui.Brightness = 0.35, 1.2
	gui.Parent = on
	local f = Instance.new("Frame")
	f.Size = UDim2.fromScale(1, 1)
	f.BackgroundTransparency = 1
	f.BorderSizePixel = 0
	f.Parent = gui
	return f
end
local function words(parent: Frame, y: number, tall: number, size: number, color: Color3, says: string): TextLabel
	local l = Instance.new("TextLabel")
	l.Position, l.Size = UDim2.fromScale(0, y), UDim2.fromScale(1, tall)
	l.BackgroundTransparency = 1
	l.BorderSizePixel = 0
	l.Font = Enum.Font.RobotoCondensed
	l.TextSize, l.TextColor3, l.Text = size, color, says
	l.Parent = parent
	return l
end
-- How large letters may be so that a word fits.
local function fit(says: string, wide: number, tall: number): number
	return math.floor(math.min(tall * 220 * 0.36, wide * 220 / math.max(3, #says) * 1.75))
end
local function label(c: any, says: string, y: number)
	if says == "" then
		return
	end
	local wide, tall = math.max(0.5, #says * 0.075), 0.13
	local plate = part(c, "Name", Vector3.new(wide, tall, 0.01), CFrame.new(0, y, 0), ink.pit)
	plate.Transparency = 1
	words(print_(plate, wide, tall), 0, 1, 24, ink.white, says)
end

local kinds: { [string]: (any, any) -> () } = {}
local function key(c: any, row: any)
	local w, h = row.wide, row.tall
	part(c, "Rim", Vector3.new(w + 0.05, h + 0.05, 0.05), CFrame.new(0, 0, -0.02), ink.pit)
	c.cap = part(c, "Cap", Vector3.new(w - 0.02, h - 0.02, 0.08), CFrame.new(0, 0, -0.06), row.color or ink.cap)
	c.home = CFrame.new(0, 0, -0.06)
	local face = print_(c.cap, w, h)
	local edge = Instance.new("UIStroke")
	edge.Color, edge.Thickness = ink.line, 2
	edge.Parent = face
	local size = fit(row.name, w, h)
	words(face, 0.08, 0.42, size, ink.white, row.name)
	local lamp = Instance.new("Frame")
	lamp.Position, lamp.Size = UDim2.fromScale(0.1, 0.54), UDim2.fromScale(0.8, 0.34)
	lamp.BackgroundColor3, lamp.BackgroundTransparency, lamp.BorderSizePixel = ink.green, 1, 0
	lamp.Parent = face
	c.lamp, c.says = lamp, words(face, 0.54, 0.34, math.min(size, math.floor(h * 220 * 0.28)), ink.green, "")
	c.says.ZIndex = 2
end
function kinds.key(c: any, row: any)
	key(c, row)
end
function kinds.guard(c: any, row: any)
	key(c, row)
	c.cover = part(c, "Cover", Vector3.new(row.wide + 0.08, row.tall + 0.08, 0.14), CFrame.new(0, 0, -0.12), ink.guard)
	c.cover.Transparency = 0.45
	c.lid = 0
end
function kinds.toggle(c: any, row: any)
	local nut = CFrame.Angles(0, math.pi / 2, 0)
	part(c, "Nut", Vector3.new(0.06, 0.2, 0.2), CFrame.new(0, 0, -0.03) * nut, ink.metal, Enum.Material.Metal, true)
	c.bat = part(c, "Bat", Vector3.new(0.24, 0.06, 0.06), CFrame.new(), ink.metal, Enum.Material.Metal, true)
	c.tip = part(c, "Tip", Vector3.new(0.1, 0.085, 0.085), CFrame.new(), row.color or ink.grip, nil, true)
	c.flip, c.long = 0, 0.24
	label(c, row.name, -0.25)
end
function kinds.master(c: any, row: any)
	part(c, "Slot", Vector3.new(0.3, 0.52, 0.05), CFrame.new(0, 0, -0.02), ink.pit)
	c.bat = part(c, "Bat", Vector3.new(0.3, 0.09, 0.09), CFrame.new(), ink.metal, Enum.Material.Metal, true)
	c.tip = part(c, "Tip", Vector3.new(0.17, 0.2, 0.2), CFrame.new(), row.color or ink.grip, nil, true)
	c.flip, c.long = 0, 0.3
	label(c, row.name, -0.36)
end
function kinds.knob(c: any, row: any)
	local r = row.wide / 2
	local lie = CFrame.Angles(0, math.pi / 2, 0)
	part(c, "Skirt", Vector3.new(0.05, r * 2.5, r * 2.5), CFrame.new(0, 0, -0.025) * lie, ink.pit, nil, true)
	part(c, "Cap", Vector3.new(0.17, r * 1.9, r * 1.9), CFrame.new(0, 0, -0.12) * lie, row.color or ink.metal, Enum.Material.Metal, true)
	c.cap = part(c, "Top", Vector3.new(0.05, r * 1.6, r * 1.6), CFrame.new(0, 0, -0.21) * lie, ink.grip, nil, true)
	c.hand = part(c, "Hand", Vector3.new(r * 0.24, r * 0.9, 0.02), CFrame.new(), ink.pit)
	c.turned = 0
	label(c, row.name, -r * 1.25 - 0.1)
end

local function pose(c: any, dt: number): boolean
	local busy = false
	if c.home then
		local dip = S.rules.dip(os.clock() - c.pressed)
		c.cap.CFrame = c.at * c.home * CFrame.new(0, 0, 0.045 * dip)
		busy = dip > 0 or os.clock() - c.pressed < 0.05
	end
	if c.cover then
		local to = if c.open then 1 else 0
		c.lid += (to - c.lid) * math.min(1, dt * 12)
		if math.abs(to - c.lid) < 0.01 then
			c.lid = to
		else
			busy = true
		end
		local hinge = CFrame.new(0, c.row.tall / 2 + 0.04, -0.05)
		c.cover.CFrame = c.at * hinge * CFrame.Angles(math.rad(105) * c.lid, 0, 0) * CFrame.new(0, -c.row.tall / 2 - 0.04, -0.07)
	end
	if c.bat then
		local to = if c.on then 1 else -1
		c.flip = S.rules.snap(c.flip, to, dt)
		busy = busy or c.flip ~= to
		local lean = c.at * CFrame.Angles(math.rad(26) * c.flip, 0, 0)
		local lie = CFrame.Angles(0, math.pi / 2, 0)
		c.bat.CFrame = lean * CFrame.new(0, 0, -c.long / 2) * lie
		c.tip.CFrame = lean * CFrame.new(0, 0, -c.long) * lie
	end
	if c.hand then
		c.turned += (c.to - c.turned) * math.min(1, dt * 14)
		if math.abs(c.to - c.turned) < 0.2 then
			c.turned = c.to
		else
			busy = true
		end
		local r = c.row.wide / 2
		c.hand.CFrame = c.at * CFrame.Angles(0, 0, -math.rad(c.turned)) * CFrame.new(0, r * 0.36, -0.235)
	end
	return busy
end
local function lit(c: any)
	if not c.says then
		return
	end
	local all_ = testing > os.clock()
	local says = if all_ and c.word == "" then "ON" else c.word
	local tone: Color3 = (ink :: any)[c.tone] or ink.green
	if c.says.Text ~= says then
		c.says.Text = says
	end
	c.says.TextColor3 = if c.solid or all_ then ink.pit else tone
	c.lamp.BackgroundColor3 = tone
	c.lamp.BackgroundTransparency = if says ~= "" and (c.solid or all_) then 0 else 1
end
local function press(c: any, way: number)
	local done, open = S.rules.press(c.row.kind, c.open)
	c.open, c.moved = open, true
	c.pressed = if done then os.clock() else c.pressed
	if S.feel then
		S.feel:Press(c.at.Position, { volume = S.cfg.volume, pitch = if c.row.kind == "knob" then 1.5 else 1.1 })
	end
	if done then
		c.act(way)
	end
end
local function hover(c: any, on: boolean, way: number)
	if on then
		over = { c = c, way = way }
	elseif over and over.c == c and over.way == way then
		over = nil
	end
	if c.cap then
		c.plain = c.plain or c.cap.Color
		c.cap.Color = if over and over.c == c then c.plain:Lerp(ink.white, 0.22) else c.plain
	end
end
-- What a hand or a thumb can hit, a little larger than what one sees.
local function touch(c: any, size: Vector3, x: number, way: number)
	local hit = part(c, "Touch", size, CFrame.new(x, 0, -0.1), ink.pit)
	hit.Transparency = 1
	hit.CanQuery = true
	local click = Instance.new("ClickDetector")
	click.MaxActivationDistance = S.cfg.reach
	click.Parent = hit
	click.MouseClick:Connect(function()
		press(c, way)
	end)
	click.MouseHoverEnter:Connect(function()
		hover(c, true, way)
	end)
	click.MouseHoverLeave:Connect(function()
		hover(c, false, way)
	end)
end
function S:Make(parent: Instance, at: CFrame, given: any, pressed: (number) -> ()): any
	local row = {
		kind = given.kind, name = given.name or "", tip = given.tip or "",
		wide = given.wide or 0.3, tall = given.tall or 0.3,
		color = if given.color and given.color ~= "" then Color3.fromHex(given.color) else nil,
	}
	local draw = assert(kinds[row.kind], "vehicle/controls has no control called " .. tostring(row.kind))
	local model = Instance.new("Model")
	model.Name = "Control_" .. row.name
	local c: any = { row = row, at = at, model = model, act = pressed, pressed = -9, open = false, on = false, word = "", tone = "green", to = 0, moved = true }
	draw(c, row)
	if row.kind == "knob" then
		-- Seen from the front the right hand is on the side of -x.
		touch(c, Vector3.new(row.wide * 0.75, row.wide * 1.5, 0.3), -row.wide * 0.375, 1)
		touch(c, Vector3.new(row.wide * 0.75, row.wide * 1.5, 0.3), row.wide * 0.375, -1)
	elseif row.kind == "toggle" or row.kind == "master" then
		touch(c, Vector3.new(0.34, if row.kind == "master" then 0.6 else 0.42, 0.34), 0, 0)
	else
		touch(c, Vector3.new(row.wide + 0.06, row.tall + 0.06, 0.24), 0, 0)
	end
	model.Parent = parent
	pose(c, 1)
	function c.Set(state: any)
		local word, tone = state.says or "", state.tone or "green"
		if c.on ~= (state.on == true) or state.turned and c.to ~= state.turned then
			c.moved = true
		end
		c.on, c.to = state.on == true, state.turned or c.to
		if word ~= c.word or tone ~= c.tone or c.solid ~= state.solid then
			c.word, c.tone, c.solid = word, tone, state.solid
			lit(c)
		end
	end
	table.insert(all, c)
	return c
end
-- Every lamp at once, so one sees that none is broken.
function S:Test(seconds: number)
	testing = os.clock() + seconds
	for _, c in all do
		lit(c)
	end
	task.delay(seconds + 0.05, function()
		for _, c in all do
			lit(c)
		end
	end)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["vehicle/controls"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
end
function S:Start()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Controls"
	gui.ResetOnSpawn, gui.IgnoreGuiInset, gui.DisplayOrder = false, true, 30
	gui.Parent = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
	tip = Instance.new("TextLabel")
	tip.Name = "Tip"
	tip.Visible = false
	tip.TextSize = 17
	tip.AutomaticSize = Enum.AutomaticSize.X
	tip.Size = UDim2.fromOffset(0, 26)
	tip.TextXAlignment = Enum.TextXAlignment.Left
	S.style:Text(tip, "body")
	S.style:Loose(tip, "body")
	tip.Parent = gui
	UserInputService.InputChanged:Connect(function(input: InputObject)
		if over and over.c.hand and input.UserInputType == Enum.UserInputType.MouseWheel then
			press(over.c, if input.Position.Z > 0 then 1 else -1)
		end
	end)
	RunService.RenderStepped:Connect(function(dt: number)
		for _, c in all do
			if c.moved then
				c.moved = pose(c, dt)
			end
		end
		local row = over and over.c.row
		tip.Visible = row ~= nil and row.tip ~= ""
		if tip.Visible then
			local mouse = UserInputService:GetMouseLocation()
			tip.Position = UDim2.fromOffset(mouse.X + 20, mouse.Y - 12)
			local says = row.tip .. (if row.kind == "knob" then (if over.way > 0 then "  +" else "  −") else "")
			if tip.Text ~= says then
				tip.Text = says
			end
		end
	end)
end
return S
