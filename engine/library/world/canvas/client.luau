--!strict
-- Shows the pictures, and the brush of this player: aim, palette, sizes.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
type Board = { cfg: any, rows: number, grid: any, part: BasePart?, gui: SurfaceGui?, fields: { [number]: Frame } }
local boards: { [string]: Board } = {}
local mine: Board? = nil
local ui: { [string]: any } = {}
local color, size = 0, 1
local stroke: { points: { Vector2 }, last: Vector2?, first: boolean, sent: number } = { points = {}, last = nil, first = true, sent = 0 }
local down = false
S.Picked = ""
local function tint(sign: string, b: Board, x: number, y: number): (Color3, number)
	local i = string.find(S.rules.signs, sign, 1, true)
	if i then
		return Color3.fromHex(S.cfg.palette[i] or "#20262d"), 0
	end
	local want = if b.cfg.template[y] then string.sub(b.cfg.template[y], x, x) else "."
	local k = if want ~= "" then string.find(S.rules.signs, want, 1, true) else nil
	-- What is still to be filled in is pale.
	return if k then Color3.fromHex(S.cfg.palette[k] or "#20262d") else Color3.new(1, 1, 1), if k then 0.74 else 1
end
local function field(b: Board, x: number, y: number)
	local gui = b.gui
	if not gui then
		return
	end
	local i = (y - 1) * b.cfg.cells + x
	local tone, clear = tint(b.grid[y][x], b, x, y)
	local one = b.fields[i]
	if clear == 1 then
		if one then
			one:Destroy()
			b.fields[i] = nil
		end
		return
	end
	if not one then
		one = Instance.new("Frame")
		one.BorderSizePixel = 0
		-- A hair bigger than its field, so that no seams show.
		one.Size = UDim2.new(1 / b.cfg.cells, 1, 1 / b.rows, 1)
		one.Position = UDim2.fromScale((x - 1) / b.cfg.cells, (y - 1) / b.rows)
		one.Parent = gui
		b.fields[i] = one
	end
	one.BackgroundColor3, one.BackgroundTransparency = tone, clear
end
local function whole(b: Board)
	for y = 1, b.rows do
		for x = 1, b.cfg.cells do
			field(b, x, y)
		end
	end
end
local function paint(b: Board, points: { Vector2 }, wide: number, sign: string)
	for i, at in points do
		S.rules.paint(b.grid, S.rules.line(points[math.max(1, i - 1)], at), wide, sign, function(x: number, y: number)
			field(b, x, y)
		end)
	end
end
local function send()
	local b = mine
	if not b or #stroke.points == 0 then
		return
	end
	S.net:Request("paint", { board = b.cfg.key, points = S.rules.pack(stroke.points), color = color, size = size, first = stroke.first })
	stroke.points, stroke.first, stroke.sent = {}, false, os.clock()
end
--- Goes on with the line to a field of the board somebody draws on.
function S:To(at: Vector2)
	local b = mine
	if not b or stroke.last == at then
		return
	end
	paint(b, { stroke.last or at, at }, size, if color < 0 then "." else string.sub(S.rules.signs, color + 1, color + 1))
	stroke.last = at
	table.insert(stroke.points, at)
	if #stroke.points >= 30 then
		send()
	end
end
--- Lifts the brush, the next point begins a new line.
function S:Up()
	send()
	stroke = { points = {}, last = nil, first = true, sent = 0 }
end
--- Which field lies under a point of the screen, nil beside the board.
function S:Cell(screen: Vector2): Vector2?
	local b = mine
	local camera = workspace.CurrentCamera
	local part = if b then b.part else nil
	if not b or not part or not camera then
		return nil
	end
	local ray = camera:ViewportPointToRay(screen.X, screen.Y)
	local from, way = part.CFrame:PointToObjectSpace(ray.Origin), part.CFrame:VectorToObjectSpace(ray.Direction)
	if way.Z < 1e-4 then
		return nil
	end
	local hit = from + way * ((-part.Size.Z / 2 - from.Z) / way.Z)
	-- Seen from the front, right on the board is left in its own space.
	local x = math.floor((0.5 - hit.X / part.Size.X) * b.cfg.cells) + 1
	local y = math.floor((0.5 - hit.Y / part.Size.Y) * b.rows) + 1
	return if x >= 1 and y >= 1 and x <= b.cfg.cells and y <= b.rows then Vector2.new(x, y) else nil
end
local function mark()
	for i, button in ui.colors do
		button.Ring.Enabled = i - 1 == color
	end
	ui.rubber.Ring.Enabled = color < 0
	for i, button in ui.sizes do
		button.Ring.Enabled = S.cfg.sizes[i] == size
	end
end
--- Chooses a colour by its place in the palette from 0, -1 is the rubber, and a brush size.
function S:Pick(newColor: number?, newSize: number?)
	color, size = newColor or color, newSize or size
	mark()
end
local function ring(button: Instance)
	local line = Instance.new("UIStroke")
	line.Name = "Ring"
	line.Thickness = 3
	line.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	line.Color = S.style.colors.accent
	line.Enabled = false
	line.Parent = button
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Palette"
	gui.ResetOnSpawn = false
	gui.Enabled = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local n = #S.cfg.palette
	local each = math.clamp(math.ceil(n / 2), 5, 16)
	local lines = math.ceil(n / each)
	local wide = math.max(each * 32 + 12, 330)
	local panel = Instance.new("Frame")
	panel.Name = "Palette"
	panel.AnchorPoint = Vector2.new(0.5, 1)
	panel.Position = UDim2.new(0.5, 0, 1, -10)
	panel.Size = UDim2.fromOffset(wide, lines * 32 + 50)
	S.style:Panel(panel)
	panel.Parent = gui
	ui.gui, ui.colors, ui.sizes = gui, {}, {}
	local function button(name: string, text: string, x: number, y: number, w: number, h: number, tone: Color3?, fn: () -> ()): TextButton
		local b = Instance.new("TextButton")
		b.Name = name
		b.Text = text
		b.TextSize = 14
		b.Position, b.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(w, h)
		S.style:Button(b, false, tone)
		ring(b)
		b.Activated:Connect(function()
			fn()
		end)
		b.Parent = panel
		return b
	end
	local left = (wide - each * 32) / 2
	for i, hex in S.cfg.palette do
		ui.colors[i] = button("Color" .. i, "", left + (i - 1) % each * 32 + 2, 6 + (i - 1) // each * 32, 28, 28, Color3.fromHex(hex), function()
			S:Pick(i - 1)
		end)
	end
	local y = lines * 32 + 10
	local x = 8
	for i, one in S.cfg.sizes do
		ui.sizes[i] = button("Size" .. i, tostring(one), x, y, 28, 32, nil, function()
			S:Pick(nil, one)
		end)
		x += 32
	end
	local rest = math.floor((wide - 8 - x) / 4)
	for k, one in { { "Rubber", S.cfg.rubber }, { "Undo", S.cfg.undo }, { "Clear", S.cfg.clear }, { "Done", S.cfg.done } } do
		local b: TextButton
		b = button(one[1], one[2], x + (k - 1) * rest, y, rest - 4, 32, nil, function()
			if k == 1 then
				S:Pick(-1)
			else
				S.net:Ask("easeldo", { act = string.lower(one[1]) }, function(ok)
					if not ok then
						S.style:Shake(b)
					end
				end)
			end
		end)
		if k == 1 then
			ui.rubber = b
		end
	end
	gui.Parent = player:WaitForChild("PlayerGui")
	mark()
end
local function easel(key: string)
	S:Up()
	mine = boards[key]
	S.Picked = key
	ui.gui.Enabled = mine ~= nil
	down = false
	local b = mine
	local part = if b then b.part else nil
	if b and part then
		-- Straight in front of it, so that a finger draws where it is seen.
		local far = math.max(b.cfg.high * 1.25, b.cfg.wide * 0.75) + 2
		S.modes:Set("fixed", CFrame.lookAt((part.CFrame * CFrame.new(0, -b.cfg.high * 0.18, -far)).Position, (part.CFrame * CFrame.new(0, -b.cfg.high * 0.18, 0)).Position))
	else
		S.modes:Set("default")
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/canvas"]
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.modes = ctx.systems["camera/modes"]
	size = cfg.sizes[1] or 1
	for _, one in cfg.boards do
		local rows = S.rules.rows(one.cells, one.wide, one.high)
		boards[one.key] = { cfg = one, rows = rows, grid = S.rules.grid(one.cells, rows), part = nil, gui = nil, fields = {} }
	end
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "painted" then
			local points = S.rules.unpack(d.points)
			if points and boards[d.board] then
				paint(boards[d.board], points, d.size, d.sign)
			end
		elseif topic == "picture" then
			local b = boards[d.board]
			if b then
				b.grid = S.rules.grid(b.cfg.cells, b.rows, string.split(d.rows, "/"))
				whole(b)
			end
		elseif topic == "easel" then
			easel(d.board)
		end
	end)
end
function S:Start()
	build()
	task.spawn(function()
		local props = workspace:WaitForChild("Props")
		for key, b in boards do
			local part = props:WaitForChild("Canvas_" .. key)
			if part and part:IsA("BasePart") then
				local gui = Instance.new("SurfaceGui")
				gui.Name = "Picture"
				gui.Face = Enum.NormalId.Front
				gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
				gui.PixelsPerStud = 40
				gui.LightInfluence = 1
				gui.Parent = part
				b.part, b.gui = part, gui
				whole(b)
			end
		end
	end)
	local function point(input: InputObject)
		local at = S:Cell(Vector2.new(input.Position.X, input.Position.Y))
		if at then
			S:To(at)
		elseif stroke.last then
			S:Up()
		end
	end
	local function draws(input: InputObject): boolean
		return input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch
	end
	UserInputService.InputBegan:Connect(function(input, taken)
		if mine and not taken and draws(input) then
			down = true
			point(input)
		end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if mine and down and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
			point(input)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if down and draws(input) then
			down = false
			S:Up()
		end
	end)
	RunService.Heartbeat:Connect(function()
		if #stroke.points > 0 and os.clock() - stroke.sent > 0.15 then
			send()
		end
	end)
end
--- The signs of a picture as this device shows it.
function S:Rows(key: string): { string }
	return S.rules.texts(boards[key].grid)
end
return S
