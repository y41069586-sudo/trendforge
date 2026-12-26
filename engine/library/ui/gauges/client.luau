--!strict
-- Dials, levers, lamps and a plan from above. Painted once, moved every frame.
-- Without pictures every instrument falls back to plain frames.
local RunService = game:GetService("RunService")
local S = {} :: any
local moving: { [any]: boolean } = {}
local dark = Color3.fromRGB(20, 21, 24)
local chalk = Color3.fromRGB(244, 241, 226)

local function hue(c: Color3): { number }
	return { c.R, c.G, c.B }
end
local function plain(parent: Instance, name: string, size: UDim2, position: UDim2, anchor: Vector2?): Frame
	local f = Instance.new("Frame")
	f.Name = name
	f.Size, f.Position, f.AnchorPoint = size, position, anchor or Vector2.zero
	f.BorderSizePixel = 0
	f.Parent = parent
	return f
end
local function round(f: Instance, share: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(share, 0)
	c.Parent = f
end
local full, half = UDim2.fromScale(1, 1), Vector2.new(0.5, 0.5)
function S:Init(_cfg: any, ctx: any)
	S.style = ctx.systems["ui/style"]
	S.paint = ctx.systems["ui/paint"]
	S.rules = ctx.shared["ui/paint"]
end
function S:Start()
	RunService.RenderStepped:Connect(function(dt: number)
		local k = 1 - math.exp(-dt * 9)
		for g in moving do
			if not g.frame.Parent then
				moving[g] = nil
			elseif math.abs(g.want - g.now) > 0.0004 then
				g.now += (g.want - g.now) * k
				g.Move(g.now)
			end
		end
	end)
end
-- The metal of a ring, warm or cold like the game.
local function tint(): { number }
	return hue(Color3.new(0.5, 0.5, 0.51):Lerp(S.style.colors.second, 0.18))
end
local function picture(parent: Instance, name: string, order: number, key: string, painter: () -> any, missing: (() -> ())?): ImageLabel
	local l = S.paint:Label(parent, name)
	l.ZIndex = order
	S.paint:Fill(l, key, painter, function(ok: boolean)
		if not ok then
			l:Destroy()
			if missing then
				-- Whoever called knows the label first.
				task.defer(missing)
			end
		end
	end)
	return l
end

-- Boards --------------------------------------------------------------------------
function S:Board(gui: Instance, name: string, wide: number, high: number, role: string?): any
	local f = plain(gui, name, UDim2.fromOffset(wide, high), UDim2.new())
	S.style:Panel(f, role)
	local board = { frame = f, wide = wide, high = high, texts = {} :: { any }, scale = 1 }
	function board.Scale(k: number)
		board.scale = k
		f.Size = UDim2.fromOffset(math.round(wide * k), math.round(high * k))
		for _, t in board.texts do
			t.label.TextSize = math.max(12, math.round(t.size * k))
		end
	end
	return board
end
function S:Put(node: GuiObject, board: any, x: number, y: number, wide: number, high: number)
	node.Position = UDim2.fromScale(x / board.wide, y / board.high)
	node.Size = UDim2.fromScale(wide / board.wide, high / board.high)
end
function S:Words(board: any, name: string, x: number, y: number, wide: number, high: number, size: number, role: string?): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.Text = ""
	S:Put(l, board, x, y, wide, high)
	S.style:Text(l, role or "soft")
	l.ZIndex = 4
	table.insert(board.texts, { label = l, size = size })
	l.TextSize = math.max(12, math.round(size * board.scale))
	l.Parent = board.frame
	return l
end

-- Dials ---------------------------------------------------------------------------
type Zone = { from: number, to: number, color: Color3 }
function S:Dial(board: any, name: string, x: number, y: number, size: number, o: any): any
	local box = plain(board.frame, name, full, UDim2.new())
	box.BackgroundTransparency = 1
	S:Put(box, board, x, y, size, size)
	local from: number, to: number = o.from or 0, o.to
	local zones, key = {}, `dial {o.big} {o.small}`
	for _, z in o.zones or {} :: { Zone } do
		local a, b = math.clamp((z.from - from) / (to - from), 0, 1), math.clamp((z.to - from) / (to - from), 0, 1)
		table.insert(zones, { from = a, to = b, color = hue(z.color) })
		key ..= ` {math.round(a * 100)}-{math.round(b * 100)}{z.color:ToHex()}`
	end
	local side = if size > 90 then 256 else 176
	picture(box, "Face", 1, key .. side, function()
		return S.rules.dial(side, o.big, o.small, zones, tint(), S.paint.rest)
	end, function()
		local back = plain(box, "Back", full, UDim2.new())
		back.BackgroundColor3 = dark
		round(back, 0.5)
	end)
	local color: Color3 = o.needle or Color3.fromRGB(236, 84, 52)
	local needle: any
	needle = picture(box, "Needle", 3, `needle {color:ToHex()}`, function()
		return S.rules.needle(192, hue(color), S.paint.rest)
	end, function()
		local arm = plain(box, "Arm", full, UDim2.new())
		arm.BackgroundTransparency = 1
		arm.ZIndex = 3
		plain(arm, "Tip", UDim2.fromScale(0.03, 0.34), UDim2.fromScale(0.485, 0.16)).BackgroundColor3 = color
		needle = arm :: any
	end)
	picture(box, "Glass", 4, "shine", function()
		return S.rules.shine(192, S.paint.rest)
	end)
	-- Numbers only where they can be read, a small dial shows its colours.
	local letters = {}
	local function text(called: string, sx: number, sy: number, wide: number, tall: number, big: number, role: string): TextLabel
		local l = Instance.new("TextLabel")
		l.Name = called
		l.BackgroundTransparency = 1
		l.AnchorPoint = half
		l.Position, l.Size = UDim2.fromScale(sx, sy), UDim2.fromScale(wide, tall)
		S.style:Text(l, role)
		l.TextColor3 = chalk
		l.TextStrokeTransparency = 1
		l.ZIndex = 2
		l.Text = ""
		l.Parent = box
		table.insert(board.texts, { label = l, size = big })
		return l
	end
	if size >= 100 then
		for i = 0, o.big do
			local turn = math.rad(S.rules.angle(i / o.big))
			local value = from + (to - from) * i / o.big
			local l = text("Number", 0.5 + math.sin(turn) * 0.235, 0.5 - math.cos(turn) * 0.235, 0.24, 0.13, size * 0.1, "body")
			l.Text = if o.marks then o.marks[i + 1] or "" else tostring(math.round(value))
			l.TextTransparency = 0.12
			table.insert(letters, l)
		end
	end
	-- The name stands under the instrument, inside is only room for the number.
	local title = S:Words(board, name .. "Title", x - 6, y + size - 1, size + 12, 20, 14)
	title.Text = o.title or name
	local value = text("Value", 0.5, 0.79, 0.46, 0.2, size * 0.18, "value")
	local old = board.Scale
	function board.Scale(k: number)
		old(k)
		for _, l in letters do
			l.Visible = size * 0.1 * k >= 9.5
		end
	end
	board.Scale(board.scale)
	local dial: any = { frame = box, now = 0, want = 0 }
	function dial.Move(v: number)
		needle.Rotation = S.rules.angle(v)
	end
	-- The needle swings there, the number stands at once.
	function dial.Set(v: number, says: string?, tone: Color3?)
		dial.want = math.clamp((v - from) / (to - from), 0, 1)
		value.Text = says or ""
		value.TextColor3 = tone or chalk
	end
	dial.Move(0)
	moving[dial] = true
	return dial
end

-- Earth and sky -------------------------------------------------------------------
function S:Horizon(board: any, name: string, x: number, y: number, size: number): any
	local box = plain(board.frame, name, full, UDim2.new())
	box.BackgroundTransparency = 1
	S:Put(box, board, x, y, size, size)
	local label = S.paint:Label(box, "Window")
	local pitched, rolled = 999, 999
	local strips: { Frame }? = nil
	-- Painted small and drawn larger, it changes many times a second.
	local live = S.paint:Live(label, 132, 132)
	if live then
		picture(box, "Glass", 4, "shine", function()
			return S.rules.shine(192, S.paint.rest)
		end)
	else
		label:Destroy()
		-- Thin strips of ground, because Roblox does not cut off what is turned.
		local sky = plain(box, "Sky", UDim2.fromScale(0.84, 0.84), UDim2.fromScale(0.08, 0.08))
		sky.BackgroundColor3 = Color3.fromRGB(94, 168, 214)
		local list = {}
		for i = 1, 24 do
			local strip = plain(sky, "Earth", UDim2.fromScale(1 / 24, 0.5), UDim2.fromScale((i - 1) / 24, 1), Vector2.new(0, 1))
			strip.BackgroundColor3 = Color3.fromRGB(150, 98, 52)
			list[i] = strip
		end
		plain(sky, "Wing", UDim2.fromScale(0.6, 0.04), UDim2.fromScale(0.5, 0.5), half).BackgroundColor3 = Color3.fromRGB(255, 200, 70)
		strips = list
	end
	local h: any = { frame = box }
	function h.Set(pitch: number, roll: number)
		local p, r = math.round(pitch * 3) / 3, math.round(roll * 1.5) / 1.5
		if p == pitched and r == rolled then
			return
		end
		pitched, rolled = p, r
		if live then
			S.rules.horizon(live.sheet, p, r, tint())
			live.Show()
		elseif strips then
			local slope = math.tan(math.rad(math.clamp(r, -80, 80)))
			for i, strip in strips do
				strip.Size = UDim2.fromScale(1 / 24, math.clamp(0.5 - p * 0.019 + (i - 12.5) / 24 * slope, 0, 1))
			end
		end
	end
	h.Set(0, 0)
	return h
end

-- Levers --------------------------------------------------------------------------
-- The whole slot is the button. Set(0) is down, Set(1) is up.
function S:Lever(board: any, name: string, x: number, y: number, wide: number, high: number, o: any): any
	local slot = Instance.new("TextButton")
	slot.Name = name
	slot.Text = ""
	slot.AutoButtonColor = false
	slot.BackgroundTransparency = 1
	slot.BorderSizePixel = 0
	S:Put(slot, board, x, y, wide, high)
	slot.Parent = board.frame
	local w, h = 2 * wide // 1, 2 * high // 1
	picture(slot, "Slot", 1, `slot {w} {h} {o.notches or 2}`, function()
		return S.rules.slot(w, h, o.notches or 2, S.paint.rest)
	end, function()
		local back = plain(slot, "Back", UDim2.fromScale(0.3, 1), UDim2.fromScale(0.35, 0))
		back.BackgroundColor3 = dark
		round(back, 0.5)
	end)
	local color: Color3 = o.color or Color3.fromRGB(206, 58, 42)
	-- The shaft comes out of the slot, the grip sits on it.
	local reach = o.size or 0.72
	local grip: any
	local function put(v: number)
		local top, low = 0.05 + reach * wide / high * 0.28, 0.95 - reach * wide / high * 0.28
		grip.Position = UDim2.fromScale(0.5, low + (top - low) * v)
	end
	local lever: any = { frame = slot, now = 0, want = 0 }
	grip = picture(slot, "Grip", 3, `grip {o.grip} {color:ToHex()}`, function()
		return S.rules.grip(112, o.grip or "ball", hue(color), S.paint.rest)
	end, function()
		grip = plain(slot, "Knob", UDim2.fromScale(0.8, 0.12), UDim2.fromScale(0.5, 0.5), half)
		grip.BackgroundColor3 = color
		grip.ZIndex = 3
		round(grip, 0.3)
		put(lever.now)
	end)
	grip.AnchorPoint = half
	grip.Size = UDim2.fromScale(reach, reach * wide / high)
	lever.Move = put
	function lever.Set(v: number)
		lever.want = math.clamp(v, 0, 1)
	end
	put(0)
	moving[lever] = true
	return lever
end
-- Lamps ---------------------------------------------------------------------------
function S:Lamp(board: any, name: string, x: number, y: number, size: number, color: Color3): any
	local box = plain(board.frame, name, full, UDim2.new())
	box.BackgroundTransparency = 1
	box.ZIndex = 3
	S:Put(box, board, x, y, size, size)
	local lamp: any = { frame = box, on = nil }
	local spare: any = nil
	local function show(tone: Color3, on: boolean): ImageLabel
		local l
		l = picture(box, if on then "On" else "Off", if on then 2 else 1, `lamp {tone:ToHex()} {on}`, function()
			return S.rules.lamp(56, hue(tone), on, S.paint.rest)
		end, function()
			if not spare then
				spare = plain(box, "Spot", UDim2.fromScale(0.5, 0.5), UDim2.fromScale(0.25, 0.25))
				round(spare, 0.5)
			end
		end)
		return l
	end
	show(color, false)
	local lights = {}
	-- Off with nil, or burning in a colour.
	function lamp.Set(tone: Color3?)
		if lamp.on == tone then
			return
		end
		lamp.on = tone
		local key = if tone then tone:ToHex() else ""
		if tone and not lights[key] then
			lights[key] = show(tone, true)
		end
		for k, l in lights do
			l.Visible = k == key
		end
		if spare then
			spare.BackgroundColor3 = tone or color:Lerp(Color3.new(), 0.75)
		end
	end
	return lamp
end

-- Seen from above -----------------------------------------------------------------
-- What parts look like from above, in the space of `base` (front is -z).
function S:Slabs(parts: { any }, base: CFrame): { any }
	local out = {}
	for _, p in parts do
		local part: BasePart = p.part
		if (p.clear or part.Transparency) > 0.4 then
			continue
		end
		local at = base:ToObjectSpace(p.home or part.CFrame)
		local size = part.Size
		local arms = { at.RightVector * size.X, at.UpVector * size.Y, at.LookVector * size.Z }
		local longest, most = arms[1], 0
		for _, a in arms do
			local flat = Vector2.new(a.X, a.Z).Magnitude
			if flat > most then
				longest, most = a, flat
			end
		end
		if most < 0.3 then
			continue
		end
		local way = Vector2.new(longest.X, longest.Z) / most
		local wide, tall = 0, 0
		for _, a in arms do
			tall += math.abs(a.Y)
			if a ~= longest then
				wide += math.abs(a.X * way.Y - a.Z * way.X)
			end
		end
		local c = part.Color
		table.insert(out, { x = at.X, z = at.Z, wide = math.max(0.3, wide), deep = most, turn = math.atan2(way.X, way.Y), y = at.Y + tall / 2, color = hue(c), gone = p.gone })
	end
	return out
end
function S:Plan(parent: Instance, name: string, parts: { any }, base: CFrame, wide: number, high: number, key: string): any
	local box = plain(parent, name, full, UDim2.new())
	box.BackgroundTransparency = 1
	local k, mx, mz = 0, 0, 0
	local seen: ImageLabel? = nil
	local marks: { [any]: any } = {}
	local plan: any = { frame = box }
	local function spot(at: Vector3): UDim2
		local p = base:PointToObjectSpace(at)
		if k == 0 then
			return UDim2.fromScale(0.5, 0.5)
		end
		return UDim2.fromScale(math.clamp(0.5 + (p.X - mx) * k / wide, 0.04, 0.96), math.clamp(0.5 + (p.Z - mz) * k / high, 0.04, 0.96))
	end
	-- Painted again after something was lost.
	function plan.Draw(list: { any }, state: string)
		local old = seen
		local slabs = S:Slabs(list, base)
		local sheet
		sheet, k, mx, mz = nil, S.rules.scale(wide, high, slabs)
		seen = picture(box, "Picture", 1, `{key} {state}`, function()
			sheet = S.rules.plan(wide, high, slabs, hue(Color3.fromRGB(16, 17, 20)), S.paint.rest)
			return sheet
		end)
		if old then
			old:Destroy()
		end
		for _, m in marks do
			m.frame.Position = spot(m.at)
		end
	end
	-- A sign over a place. The same sign only moves.
	function plan.Mark(id: any, at: Vector3, sign: string, color: Color3, share: number, size: number)
		local m = marks[id]
		local look = `{sign} {color:ToHex()} {math.floor(share * 12 + 0.5)}`
		if not m or m.look ~= look then
			local f: any = if m then m.frame else plain(box, "Mark", UDim2.fromOffset(size, size), UDim2.new(), half)
			f.BackgroundTransparency = 1
			f.ZIndex = 3
			f:ClearAllChildren()
			if S.paint.off then
				local dot = plain(f, "Dot", UDim2.fromScale(0.7, 0.7), UDim2.fromScale(0.15, 0.15))
				dot.BackgroundColor3 = color
				round(dot, 0.5)
			else
				S.style:Badge(f, sign, color, share)
			end
			m = { frame = f, look = look, at = at }
			marks[id] = m
		end
		m.at = at
		m.frame.Position = spot(at)
		return m.frame
	end
	function plan.Dot(id: any, at: Vector3, color: Color3, size: number)
		local m = marks[id]
		if not m then
			local f = plain(box, "Dot", UDim2.fromOffset(size, size), UDim2.new(), half)
			f.ZIndex = 4
			f.BackgroundColor3 = color
			round(f, 0.5)
			local edge = Instance.new("UIStroke")
			edge.Color, edge.Thickness = dark, 1.5
			edge.Parent = f
			m = { frame = f, at = at }
			marks[id] = m
		end
		m.at = at
		m.frame.Position = spot(at)
	end
	function plan.Clear(id: any?)
		for key_, m in table.clone(marks) do
			if id == nil or key_ == id then
				m.frame:Destroy()
				marks[key_] = nil
			end
		end
	end
	plan.Draw(parts, "whole")
	return plan
end
return S
