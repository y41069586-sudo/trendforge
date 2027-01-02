--!strict
-- Screens of plain frames and letters, so they need no pictures. Whatever turns
-- lies in a CanvasGroup, only that cuts off turned things.
local S = {} :: any
local ink = {
	back = Color3.fromHex("05080b"),
	tape = Color3.fromHex("1a2530"),
	line = Color3.fromHex("33434f"),
	white = Color3.fromHex("f2f5f6"),
	soft = Color3.fromHex("93a5b1"),
	green = Color3.fromHex("38e67c"),
	cyan = Color3.fromHex("62d9ff"),
	pink = Color3.fromHex("ff62e2"),
	amber = Color3.fromHex("ffb21a"),
	red = Color3.fromHex("ff4335"),
	sky = Color3.fromHex("2b7ed2"),
	earth = Color3.fromHex("7d4f25"),
	glass = Color3.fromHex("5dffa0"),
}
S.ink = ink
local mono, narrow = Enum.Font.RobotoMono, Enum.Font.RobotoCondensed
local left, right, middle = Enum.TextXAlignment.Left, Enum.TextXAlignment.Right, Enum.TextXAlignment.Center

function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["vehicle/screens"]
end
local function box(parent: Instance, x: number, y: number, w: number, h: number, color: Color3?, z: number?): Frame
	local f = Instance.new("Frame")
	f.Position, f.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(w, h)
	f.BorderSizePixel = 0
	f.BackgroundColor3 = color or ink.back
	f.BackgroundTransparency = if color then 0 else 1
	f.ZIndex = z or 1
	f.Parent = parent
	return f
end
-- Around its middle, for what turns.
local function rod(parent: Instance, w: number, h: number, color: Color3, z: number?): Frame
	local f = box(parent, 0, 0, w, h, color, z)
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	return f
end
local function ring(f: Instance, color: Color3, thick: number)
	local s = Instance.new("UIStroke")
	s.Color, s.Thickness = color, thick
	s.Parent = f
end
local function round(f: Instance, px: number)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, px)
	c.Parent = f
end
local function text(parent: Instance, x: number, y: number, w: number, h: number, size: number, color: Color3, says: string?, side: Enum.TextXAlignment?, font: Enum.Font?): TextLabel
	local l = Instance.new("TextLabel")
	l.Position, l.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(w, h)
	l.BackgroundTransparency = 1
	l.BorderSizePixel = 0
	l.Font = font or mono
	l.TextSize = size
	l.TextColor3 = color
	l.TextXAlignment = side or middle
	l.Text = says or ""
	l.ZIndex = 4
	l.Parent = parent
	return l
end
local function at(node: GuiObject, x: number, y: number)
	node.Position = UDim2.fromOffset(x, y)
end
-- Cuts off everything, turned or not.
local function pane(parent: Instance, x: number, y: number, w: number, h: number, color: Color3?): CanvasGroup
	local g = Instance.new("CanvasGroup")
	g.Position, g.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(w, h)
	g.BorderSizePixel = 0
	g.BackgroundColor3 = color or ink.back
	g.BackgroundTransparency = if color then 0 else 1
	g.ClipsDescendants = true
	g.Parent = parent
	return g
end
local function say(l: TextLabel, says: string, color: Color3?)
	if l.Text ~= says then
		l.Text = says
	end
	if color then
		l.TextColor3 = color
	end
end

-- A tape of numbers that runs past a window with the value.
local function tape(parent: Instance, x: number, y: number, w: number, h: number, step: number, gap: number, toRight: boolean, o: any?): (number, string?, Color3?) -> ()
	local own = o or {}
	local lit: Color3 = own.color or ink.white
	local g = pane(parent, x, y, w, h, if own.clear then nil else ink.tape)
	local band = if own.band then box(g, if toRight then 0 else w - 7, 0, 7, h, ink.red, 2) else nil
	local count = math.ceil(h / gap) + 2
	local rows = {}
	for i = 1, count do
		local size = math.min(15, w * 0.3)
		rows[i] = {
			label = text(g, if toRight then 16 else 2, 0, w - 18, 20, size, lit, "", if toRight then left else right),
			tick = box(g, if toRight then 0 else w - 11, 0, 11, 2, lit, 3),
			small = box(g, if toRight then 0 else w - 6, 0, 6, 2, lit, 3),
		}
	end
	local tall = 30
	local window = box(parent, x - (if toRight then 0 else 4), y + h / 2 - tall / 2, w + 4, tall, ink.back, 5)
	if own.clear then
		window.BackgroundTransparency = 1
	end
	ring(window, lit, 2)
	local value = text(window, 2, 0, w, tall, own.big or 21, lit, "", middle)
	value.ZIndex = 6
	return function(v: number, says: string?, tone: Color3?)
		for i, row in rows do
			local n, off = S.rules.tape(v, step, i, count)
			local ry = h / 2 - off * gap
			local seen = n >= 0 or own.below
			row.label.Visible, row.tick.Visible, row.small.Visible = seen and math.abs(ry - h / 2) > 24, seen, seen
			if seen then
				say(row.label, tostring(n))
				at(row.label, if toRight then 16 else 2, ry - 10)
				at(row.tick, if toRight then 0 else w - 11, ry - 1)
				at(row.small, if toRight then 0 else w - 6, ry - 1 - gap / 2)
			end
		end
		if band then
			band.Position = UDim2.fromOffset(if toRight then 0 else w - 7, h / 2 + (v - own.band) / step * gap)
		end
		say(value, says or tostring(math.round(v)), tone or lit)
	end
end
-- Earth, sky and the ladder between them, in any size and colour.
local function ladder(g: Instance, cx: number, cy: number, k: number, step: number, wide: number, color: Color3, size: number, open: boolean?): (number, number) -> ()
	local rungs = {}
	for i = -6, 6 do
		if i ~= 0 then
			local whole = i % 2 == 0
			local long = if whole then wide else wide * 0.5
			local row: any = { up = i * step, long = long, lines = {}, words = {} }
			-- An open rung leaves the middle free for what one looks at.
			for s = -1, 1, 2 do
				table.insert(row.lines, { f = rod(g, if open then long * 0.36 else long / 2, 2, color, 3), along = s * (if open then long * 0.42 else long / 4) })
				if whole then
					local l = text(g, 0, 0, 34, 16, size, color, tostring(math.abs(i * step)))
					l.AnchorPoint = Vector2.new(0.5, 0.5)
					table.insert(row.words, { f = l, along = s * (long * (if open then 0.6 else 0.5) + 15) })
				end
			end
			table.insert(rungs, row)
		end
	end
	return function(pitch: number, roll: number)
		for _, row in rungs do
			for _, list in { row.lines, row.words } :: { { any } } do
				for _, p in list do
					local x, y = S.rules.rung(pitch, roll, row.up, p.along, k)
					at(p.f, cx + x, cy + y)
					p.f.Rotation = -roll
				end
			end
		end
	end
end

-- Kinds ---------------------------------------------------------------------------
local kinds: { [string]: (Instance, number, number, any) -> (any) -> () } = {}

function kinds.flight(root: Instance, w: number, h: number, o: any)
	local top, low = 34, h - 40
	local tall = low - top
	local gx, gw = 74, w - 74 - 92
	local g = pane(root, gx, top, gw, tall, ink.sky)
	local cx, cy, k = gw / 2, tall / 2, tall / 46
	local earth = rod(g, 900, 900, ink.earth, 1)
	local edge = rod(g, 900, 2, ink.white, 2)
	local rungs = ladder(g, cx, cy, k, 5, gw * 0.46, ink.white, 12)
	-- The arc of the bank with its pointer.
	local r = tall * 0.44
	for _, a in { -60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60 } do
		local t = rod(g, 2, if a % 30 == 0 then 13 else 8, ink.white, 4)
		at(t, cx + math.sin(math.rad(a)) * r, cy - math.cos(math.rad(a)) * r)
		t.Rotation = a
	end
	local pointer = rod(g, 9, 9, ink.amber, 5)
	-- The plane itself never moves.
	for s = -1, 1, 2 do
		box(g, cx + (if s < 0 then -58 else 22), cy - 3, 36, 6, ink.back, 6)
		box(g, cx + (if s < 0 then -57 else 23), cy - 2, 34, 4, ink.amber, 7)
		box(g, cx + (if s < 0 then -27 else 23), cy - 2, 4, 13, ink.amber, 7)
	end
	box(g, cx - 3, cy - 3, 6, 6, ink.amber, 7)
	-- Where it really flies to.
	local path = rod(g, 13, 13, ink.green, 6)
	path.BackgroundTransparency = 1
	round(path, 7)
	ring(path, ink.green, 2)
	local wing = rod(g, 34, 2, ink.green, 6)
	local speed = tape(root, 4, top, 66, tall, 20, 34, false, { band = o.stall })
	local height = tape(root, w - 88, top, 66, tall, 20, 30, true)
	-- Climb as a bar beside the height.
	local cb = box(root, w - 18, top + 20, 14, tall - 40, ink.tape)
	for i = 0, 4 do
		box(cb, 0, (tall - 41) * i / 4, 6, 1, ink.soft, 2)
	end
	local climb = box(cb, 4, 0, 6, 0, ink.green, 3)
	local mode = text(root, gx, 6, gw, 22, 15, ink.green, "", middle, narrow)
	text(root, 4, 8, 66, 20, 13, ink.soft, "SPEED", middle, narrow)
	text(root, w - 88, 8, 66, 20, 13, ink.soft, "HEIGHT", middle, narrow)
	-- Heading below, as a tape that lies.
	local hg = pane(root, gx, low + 6, gw, 30, ink.tape)
	local marks = {}
	for i = 1, 15 do
		marks[i] = { tick = box(hg, 0, 0, 2, 8, ink.white, 2), label = text(hg, 0, 9, 30, 18, 13, ink.white) }
	end
	box(hg, gw / 2 - 1, 0, 3, 30, ink.pink, 5)
	local warn = text(g, 0, tall * 0.68, gw, 30, 24, ink.red, "", middle, narrow)
	warn.ZIndex = 9
	return function(s: any)
		local pitch, roll = s.pitch or 0, s.roll or 0
		local x, y, turn = S.rules.horizon(pitch, roll, k)
		at(edge, cx + x, cy + y)
		edge.Rotation = turn
		local t = math.rad(turn)
		at(earth, cx + x - math.sin(t) * 450, cy + y + math.cos(t) * 450)
		earth.Rotation = turn
		rungs(pitch, roll)
		at(pointer, cx + math.sin(t) * (r - 14), cy - math.cos(t) * (r - 14))
		pointer.Rotation = turn + 45
		local fall = math.deg(math.atan2(s.climb or 0, math.max(20, s.speed or 0)))
		local py = math.clamp((pitch - fall) * k, -cy + 12, cy - 12)
		at(path, cx, cy + py)
		at(wing, cx, cy + py)
		path.Visible = (s.speed or 0) > 30
		wing.Visible = path.Visible
		local slow = o.stall and (s.speed or 0) < o.stall * 1.05 and (s.height or 0) > 8
		speed(s.speed or 0, nil, if slow then ink.red else nil)
		height(s.height or 0)
		local v = math.clamp((s.climb or 0) / 40, -1, 1) * (tall - 40) / 2
		climb.Position, climb.Size = UDim2.fromOffset(4, (tall - 40) / 2 - math.max(0, v)), UDim2.fromOffset(6, math.abs(v))
		climb.BackgroundColor3 = if (s.climb or 0) < -20 then ink.red else ink.green
		say(mode, s.mode or "")
		for i, m in marks do
			local n, off = S.rules.tape(s.heading or 0, 10, i, 15)
			at(m.tick, gw / 2 + off * 26 - 1, 0)
			at(m.label, gw / 2 + off * 26 - 15, 9)
			say(m.label, if n % 30 == 0 then S.rules.rose(n) else "")
		end
		say(warn, if s.stall and os.clock() % 0.5 < 0.32 then "STALL" elseif (s.climb or 0) < -24 and (s.height or 0) < 160 and os.clock() % 0.5 < 0.32 then "PULL UP" else "")
	end
end

function kinds.map(root: Instance, w: number, h: number, _o: any)
	local cx, cy = w / 2, h - 62
	local r = h - 104
	local g = pane(root, 0, 0, w, h, ink.back)
	for i = 1, 2 do
		local c = rod(g, r * i, r * i, ink.back, 1)
		c.BackgroundTransparency = 1
		at(c, cx, cy)
		round(c, 999)
		ring(c, ink.line, 1)
	end
	local ticks: { any } = {}
	for i = 0, 35 do
		local whole = i % 3 == 0
		ticks[i + 1] = { a = i * 10, t = rod(g, 2, if whole then 12 else 7, ink.white, 3), l = if whole then text(g, 0, 0, 30, 18, 14, ink.white, S.rules.rose(i * 10)) else nil }
		if whole then
			ticks[i + 1].l.AnchorPoint = Vector2.new(0.5, 0.5)
		end
	end
	local way = {}
	for i = 1, 6 do
		local line = rod(g, 2, 10, ink.pink, 2)
		local sign = rod(g, 11, 11, ink.back, 5)
		sign.Rotation = 45
		ring(sign, ink.cyan, 2)
		way[i] = { line = line, sign = sign, name = text(g, 0, 0, 120, 16, 13, ink.cyan, "", left, narrow) }
		way[i].name.ZIndex = 6
	end
	local storms = {}
	for i = 1, 3 do
		storms[i] = {}
		for j, tone in { ink.green, ink.amber, ink.red } do
			local blob = rod(g, 40, 40, tone, 1)
			blob.BackgroundTransparency = 0.55
			round(blob, 999)
			storms[i][j] = blob
		end
	end
	-- The vehicle.
	for _, p in { { 0, 0, 3, 26 }, { 0, -1, 24, 3 }, { 0, 10, 12, 3 } } do
		local f = rod(g, p[3], p[4], ink.white, 7)
		at(f, cx + p[1], cy + p[2])
	end
	box(g, 0, 0, w, 40, ink.back, 7)
	box(g, 0, h - 26, w, 26, ink.back, 7)
	local head = box(g, w / 2 - 32, 5, 64, 26, ink.back, 8)
	ring(head, ink.white, 2)
	local heading = text(g, w / 2 - 32, 5, 64, 26, 20, ink.white)
	local to = text(g, 8, 3, 130, 18, 14, ink.pink, "", left, narrow)
	local far = text(g, 8, 19, 130, 18, 14, ink.white, "", left)
	local clock = text(g, w - 130, 19, 122, 18, 14, ink.white, "", right)
	local scale = text(g, 8, h - 23, 120, 18, 13, ink.soft, "", left, narrow)
	local wind = text(g, w - 130, h - 23, 122, 18, 13, ink.green, "", right, narrow)
	text(g, w - 130, 3, 122, 18, 14, ink.soft, "ARRIVAL", right, narrow)
	for _, l in g:GetChildren() do
		if l:IsA("TextLabel") and l.AnchorPoint.X == 0 and l.ZIndex < 6 then
			l.ZIndex = 9
		end
	end
	return function(s: any)
		local x, side, turned = s.x or 0, s.side or 0, s.heading or 0
		local nextOne: any = nil
		for _, p in s.places or {} do
			if p.at > x and (not nextOne or p.at < nextOne.at) then
				nextOne = p
			end
		end
		local range = S.rules.range(if nextOne then nextOne.at - x else 6000)
		for _, m in ticks do
			local a = math.rad(m.a - turned)
			local seen = math.cos(a) > 0.3
			m.t.Visible = seen
			if m.l then
				m.l.Visible = seen
			end
			if seen then
				at(m.t, cx + math.sin(a) * (r - 5), cy - math.cos(a) * (r - 5))
				m.t.Rotation = m.a - turned
				if m.l then
					at(m.l, cx + math.sin(a) * (r - 21), cy - math.cos(a) * (r - 21))
					m.l.Rotation = m.a - turned
				end
			end
		end
		local px, py = cx, cy
		for i, row in way do
			local p = s.places and s.places[i]
			local on = p ~= nil and p.at + 200 > x
			row.line.Visible, row.sign.Visible, row.name.Visible = on, on, on
			if on then
				local a, b = S.rules.place(p.at - x, -side, turned, range)
				local qx, qy = cx + a * r, cy - b * r
				local dx, dy = qx - px, qy - py
				local long = math.sqrt(dx * dx + dy * dy)
				row.line.Size = UDim2.fromOffset(2, math.min(long, 900))
				at(row.line, px + dx / 2, py + dy / 2)
				if long > 900 then
					at(row.line, px + dx / long * 450, py + dy / long * 450)
				end
				row.line.Rotation = math.deg(math.atan2(dx, -dy))
				at(row.sign, qx, qy)
				at(row.name, qx + 14, qy - 8)
				say(row.name, p.name, if p == nextOne then ink.pink else ink.cyan)
				px, py = qx, qy
			end
		end
		for i, blobs in storms do
			local patch = s.rough and s.rough[i]
			local on = patch ~= nil and patch.to > x
			for j, blob in blobs do
				blob.Visible = on
				if on then
					local a, b = S.rules.place((patch.from + patch.to) / 2 - x, ({ 0.04, -0.05, 0.02 })[j] * range - side, turned, range)
					at(blob, cx + a * r, cy - b * r)
					local size = math.clamp((patch.to - patch.from) / range * r * ({ 1, 0.68, 0.36 })[j], 6, 700)
					blob.Size = UDim2.fromOffset(size * 1.25, size)
				end
			end
		end
		say(heading, string.format("%03d", S.rules.compass(turned)))
		say(to, if nextOne then "TO " .. string.upper(nextOne.name) else "")
		say(far, if nextOne then string.format("%.1f km", (nextOne.at - x) / 1000) else "")
		say(clock, if nextOne then S.rules.clock((nextOne.at - x) / math.max(1, s.speed or 0)) else "--:--")
		say(scale, `RANGE {range / 1000} km`)
		say(wind, s.air or "")
	end
end

function kinds.engines(root: Instance, w: number, h: number, o: any)
	local n: number = math.max(1, o.engines or 2)
	local each = (w - 12) / n
	local r = math.min(each * 0.4, 48)
	local cy = r + 24
	local dials: { any } = {}
	for i = 1, n do
		local cx = 6 + each * (i - 0.5)
		local ticks = {}
		for j = 1, 26 do
			local a = -130 + (j - 1) * 220 / 25
			local t = rod(root, 4, 11, ink.line, 2)
			at(t, cx + math.sin(math.rad(a)) * r, cy - math.cos(math.rad(a)) * r)
			t.Rotation = a
			ticks[j] = t
		end
		local hand = rod(root, 3, r * 0.52, ink.white, 3)
		text(root, cx - 40, 3, 80, 15, 12, ink.soft, if n > 1 then `ENGINE {i}` else "ENGINE", middle, narrow)
		local plate = box(root, cx - 4, cy + 8, 50, 23, ink.back, 4)
		ring(plate, ink.soft, 1)
		local heat = box(root, cx - each * 0.4, cy + r + 9, each * 0.8, 5, ink.line, 2)
		dials[i] = { cx = cx, ticks = ticks, hand = hand, value = text(plate, 0, 0, 48, 23, 17, ink.white), heat = box(heat, 0, 0, 0, 5, ink.green, 3), lit = -1 }
		dials[i].value.ZIndex = 6
	end
	local y = cy + r + 24
	box(root, 6, y - 5, w - 12, 1, ink.line, 1)
	text(root, 8, y, 60, 18, 13, ink.soft, "FUEL", left, narrow)
	local fuel = text(root, w - 90, y, 82, 18, 16, ink.white, "", right)
	local tank = box(root, 48, y + 5, w - 118, 9, ink.line, 2)
	local filled = box(tank, 0, 0, 0, 9, ink.cyan, 3)
	y += 25
	-- Wheels as three lamps the way they stand, flaps as a slider.
	text(root, 8, y + 5, 60, 18, 13, ink.soft, "WHEELS", left, narrow)
	local legs = {}
	for i, p in { { 78, 0 }, { 60, 15 }, { 96, 15 } } do
		local f = box(root, p[1], y + p[2], 32, 12, ink.back, 2)
		ring(f, ink.line, 1)
		legs[i] = f
	end
	local half = w * 0.52
	text(root, half, y + 5, 50, 18, 13, ink.soft, "FLAPS", left, narrow)
	local rail = box(root, half + 48, y + 13, w - half - 58, 3, ink.line, 2)
	local slide = box(rail, 0, -5, 9, 13, ink.cyan, 3)
	y += 34
	box(root, 6, y - 2, w - 12, 1, ink.line, 1)
	local rows = {}
	for i = 1, math.max(2, (h - y) // 18) do
		rows[i] = text(root, 10, y + 2 + (i - 1) * 18, w - 16, 17, 14, ink.green, "", left)
	end
	return function(s: any)
		for i, d in dials do
			local v = s.power and s.power[i] or 0
			local on = s.on and s.on[i] or 0
			local tone = if on == 2 then ink.red elseif v > 94 then ink.amber else ink.green
			local lit = math.floor(v / 100 * 26 + 0.5)
			if lit ~= d.lit or tone ~= d.tone then
				d.lit, d.tone = lit, tone
				for j, t in d.ticks do
					t.BackgroundColor3 = if j <= lit then tone elseif j > 24 then ink.red:Lerp(ink.back, 0.55) else ink.line
				end
			end
			local a = math.rad(-130 + v * 2.2)
			at(d.hand, d.cx + math.sin(a) * r * 0.5, cy - math.cos(a) * r * 0.5)
			d.hand.Rotation = math.deg(a)
			say(d.value, if on == 2 then "FIRE" elseif on == 0 and v < 3 then "OFF" else string.format("%.1f", v), if on == 2 then ink.red elseif on == 0 and v < 3 then ink.amber else ink.white)
			d.heat.Size = UDim2.fromOffset(each * 0.8 * math.clamp(if on == 2 then 1 else v * 0.0088, 0, 1), 5)
			d.heat.BackgroundColor3 = tone
		end
		local f = s.fuel or 0
		say(fuel, string.format("%d %%", math.ceil(f)), if f < 20 then ink.red elseif f < 40 then ink.amber else ink.white)
		filled.Size = UDim2.fromOffset((w - 118) * math.clamp(f / 100, 0, 1), 9)
		filled.BackgroundColor3 = if f < 20 then ink.red elseif f < 40 then ink.amber else ink.cyan
		local g = s.gear or 0
		for _, leg in legs do
			leg.BackgroundColor3 = if g > 0.95 then ink.green elseif g > 0.05 then ink.amber else ink.back
		end
		at(slide, (w - half - 67) * math.clamp(s.flaps or 0, 0, 1), -5)
		for i, row in rows do
			local m = s.warnings and s.warnings[i]
			say(row, if m then m.text else "", if m then ink[m.tone or "amber"] or ink.amber else nil)
		end
	end
end

-- Round instruments with a needle for whatever is older than its screens. One
-- shows one thing: `of` says which.
local bone, soot, brass = Color3.fromHex("f3e7c8"), Color3.fromHex("15130f"), Color3.fromHex("8a6a36")
function kinds.dial(root: Instance, w: number, h: number, o: any)
	local r = math.min(w, h) / 2 - 4
	local cx, cy = w / 2, h / 2
	local of: string = o.of or "speed"
	local face = pane(root, cx - r, cy - r, r * 2, r * 2, soot)
	round(face, r)
	local rim = rod(root, r * 2, r * 2, soot, 2)
	rim.BackgroundTransparency = 1
	at(rim, cx, cy)
	round(rim, r)
	ring(rim, brass, math.max(3, r * 0.05))
	local size = math.max(9, r * 0.17)
	local function out(node: GuiObject, degrees: number, far: number)
		local a = math.rad(degrees)
		at(node, r + math.sin(a) * far, r - math.cos(a) * far)
	end
	local function digit(degrees: number, far: number, says: string): TextLabel
		local l = text(face, 0, 0, r * 0.6, size * 1.2, size, bone, says, middle, narrow)
		l.AnchorPoint = Vector2.new(0.5, 0.5)
		out(l, degrees, far)
		return l
	end
	local function hand(long: number, thick: number, z: number): (number) -> ()
		local f = rod(face, thick, long * 1.25, bone, z)
		round(f, thick / 2)
		return function(degrees: number)
			out(f, degrees, long * 0.375)
			f.Rotation = degrees
		end
	end
	local function hub()
		local f = rod(face, r * 0.2, r * 0.2, brass, 9)
		round(f, r * 0.1)
		at(f, r, r)
	end
	if of == "level" then
		-- A painted ball behind glass: sky above, earth below, the plane never moves.
		local k = r / 28
		face.BackgroundColor3 = Color3.fromHex("5f8ea6")
		local earth = rod(face, r * 6, r * 6, Color3.fromHex("5d4128"), 1)
		local edge = rod(face, r * 6, 3, bone, 2)
		local rungs = ladder(face, r, r, k, 10, r * 0.7, bone, size * 0.8)
		for s = -1, 1, 2 do
			box(face, r + (if s < 0 then -r * 0.62 else r * 0.2), r - 2, r * 0.42, 5, Color3.fromHex("f2b632"), 7)
		end
		hub()
		return function(s: any)
			local x, y, turn = S.rules.horizon(s.pitch or 0, s.roll or 0, k)
			local t = math.rad(turn)
			at(edge, r + x, r + y)
			edge.Rotation = turn
			at(earth, r + x - math.sin(t) * r * 3, r + y + math.cos(t) * r * 3)
			earth.Rotation = turn
			rungs(s.pitch or 0, s.roll or 0)
		end
	elseif of == "compass" then
		-- The card turns, the mark on top stays.
		local ticks, names = {}, {}
		for i = 0, 35 do
			ticks[i] = rod(face, 2, if i % 3 == 0 then r * 0.14 else r * 0.08, bone, 3)
			if i % 3 == 0 then
				names[i] = digit(0, 0, S.rules.rose(i * 10))
			end
		end
		local mark = rod(face, r * 0.07, r * 0.3, Color3.fromHex("f2b632"), 6)
		out(mark, 0, r * 0.82)
		for x = -1, 1 do
			local f = rod(face, if x == 0 then r * 0.07 else r * 0.3, if x == 0 then r * 0.62 else r * 0.07, bone, 5)
			at(f, r + x * r * 0.15, r)
		end
		return function(s: any)
			local heading: number = s.heading or 0
			for i, tick in ticks do
				local a = i * 10 - heading
				out(tick, a, r * 0.86)
				tick.Rotation = a
				if names[i] then
					out(names[i], a, r * 0.64)
					names[i].Rotation = a
				end
			end
		end
	end
	local scale = S.rules.dials[of] or S.rules.dials.speed
	for i = 0, scale.parts * 2 do
		local a = S.rules.needle(scale, scale.low + (scale.high - scale.low) * i / (scale.parts * 2))
		local whole = i % 2 == 0
		local tick = rod(face, if whole then 3 else 2, if whole then r * 0.15 else r * 0.09, bone, 3)
		out(tick, a, r * 0.86)
		tick.Rotation = a
		if whole then
			local value = scale.low + (scale.high - scale.low) * i / (scale.parts * 2)
			digit(a, r * 0.64, tostring(math.round(value / scale.print)))
		end
	end
	-- Painted warning along the rim: too slow, too hot, too empty.
	local from, to = scale.red[1], scale.red[2]
	if of == "speed" and o.stall then
		from, to = 0, o.stall
	end
	for i = 0, 7 do
		if to > from then
			local a = S.rules.needle(scale, from + (to - from) * i / 7)
			local f = rod(face, math.max(3, r * 0.1), r * 0.05, Color3.fromHex("c33a2b"), 2)
			out(f, a, r * 0.95)
			f.Rotation = a
		end
	end
	local word = text(face, 0, r * 1.3, r * 2, size, size * 0.86, bone, if o.title and o.title ~= "" then o.title else scale.name, middle, narrow)
	word.TextTransparency = 0.15
	local lamp = rod(face, r * 0.14, r * 0.14, soot, 4)
	round(lamp, r * 0.07)
	at(lamp, r, r * 1.62)
	local hands = {}
	local n = if of == "power" then math.max(1, o.engines or 1) else 1
	for i = 1, n do
		hands[i] = hand(r * (0.72 - (i - 1) * 0.16), math.max(3, r * (0.05 + (i - 1) * 0.03)), 6 + i)
	end
	local small = if of == "height" then hand(r * 0.42, r * 0.1, 6) else nil
	hub()
	local at_: { number } = {}
	return function(s: any)
		for i, set in hands do
			local value: number = if of == "power" then (s.power and s.power[i] or 0) else (s[scale.key] or 0)
			local wanted = S.rules.needle(scale, if small then value % scale.high else value)
			-- Needles have weight, they never jump. A clock hand takes the short way over twelve.
			local now = at_[i] or wanted
			local way = if small then (wanted - now + 180) % 360 - 180 else wanted - now
			at_[i] = now + way * 0.35
			set(at_[i])
		end
		if small then
			small((s.height or 0) / scale.high / 10 * 360)
		end
		local bad = if of == "speed" then s.stall elseif of == "fuel" then (s.fuel or 0) < 20 elseif of == "climb" then (s.climb or 0) < -24 and (s.height or 0) < 160 elseif of == "power" then table.find(s.on or {}, 2) ~= nil else false
		lamp.BackgroundColor3 = if bad and os.clock() % 0.6 < 0.4 then ink.red else Color3.fromHex("3a2320")
	end
end

function kinds.numbers(root: Instance, w: number, h: number, _o: any)
	local each = w / 4
	local cells = {}
	for i, name in { "SPEED", "HEADING", "CLIMB", "HEIGHT" } do
		local x = (i - 1) * each + 6
		text(root, x, 1, each - 12, 13, 11, ink.soft, name, middle, narrow)
		local f = box(root, x, 15, each - 12, h - 18, ink.back, 1)
		ring(f, ink.line, 1)
		cells[i] = text(f, 0, 0, each - 12, h - 18, math.min((h - 18) * 0.86, (each - 14) / 2.6), ink.amber)
	end
	return function(s: any)
		say(cells[1], string.format("%03d", math.clamp(s.speed or 0, 0, 999)))
		say(cells[2], string.format("%03d", S.rules.compass(s.heading or 0)))
		say(cells[3], string.format("%+03d", math.clamp(s.climb or 0, -99, 99)))
		say(cells[4], string.format("%04d", math.clamp(s.height or 0, 0, 9999)))
	end
end

-- Clear, so only light lies on the pane.
function kinds.glass(root: Instance, w: number, h: number, o: any)
	local c = ink.glass
	local g = pane(root, 0, 0, w, h)
	local cx, cy = w / 2, h * (o.level or 0.5)
	-- As many pixels per degree as the world behind the pane has.
	local k = if o.far then o.far * math.tan(math.rad(1)) * w / o.wide else 7
	local edge = {}
	for s = -1, 1, 2 do
		table.insert(edge, { f = rod(g, w * 0.3, 2, c, 3), along = s * w * 0.2 })
	end
	local rungs = ladder(g, cx, cy, k, 5, w * 0.34, c, 13, true)
	local path = rod(g, 17, 17, c, 5)
	path.BackgroundTransparency = 1
	round(path, 9)
	ring(path, c, 2)
	local wings = {}
	for _, p in { { -17, 0, 16, 2 }, { 17, 0, 16, 2 }, { 0, -14, 2, 10 } } do
		table.insert(wings, { f = rod(g, p[3], p[4], c, 5), x = p[1], y = p[2] })
	end
	for s = -1, 1, 2 do
		box(g, cx + (if s < 0 then -20 else 8), cy - 1, 12, 2, c, 4)
	end
	local speed = tape(g, 6, h * 0.2, 54, h * 0.6, 20, 30, false, { clear = true, color = c, big = 19 })
	local height = tape(g, w - 64, h * 0.2, 54, h * 0.6, 20, 30, true, { clear = true, color = c, big = 19 })
	local heading = text(g, cx - 40, 4, 80, 20, 18, c)
	local advice = text(g, 30, h - 28, w - 60, 24, 17, c, "", middle, narrow)
	local warn = text(g, 40, h * 0.26, w - 80, 30, 26, ink.red, "", middle, narrow)
	return function(s: any)
		local pitch, roll = s.pitch or 0, s.roll or 0
		for _, e in edge do
			local x, y = S.rules.rung(pitch, roll, 0, e.along, k)
			at(e.f, cx + x, cy + y)
			e.f.Rotation = -roll
		end
		rungs(pitch, roll)
		local fall = math.deg(math.atan2(s.climb or 0, math.max(20, s.speed or 0)))
		local py = math.clamp(cy + (pitch - fall) * k, 26, h - 40)
		path.Visible = (s.speed or 0) > 30
		at(path, cx, py)
		for _, p in wings do
			p.f.Visible = path.Visible
			at(p.f, cx + p.x, py + p.y)
		end
		speed(s.speed or 0)
		height(s.height or 0)
		say(heading, string.format("%03d", S.rules.compass(s.heading or 0)))
		say(advice, string.upper(s.advice or ""))
		say(warn, if s.stall and os.clock() % 0.5 < 0.32 then "STALL" elseif (s.climb or 0) < -24 and (s.height or 0) < 160 and os.clock() % 0.5 < 0.32 then "PULL UP" else "")
	end
end

-- Printed panels -----------------------------------------------------------------
-- Plates with screws, captions, keys and knobs, as a real cockpit is made of. What
-- a hand can move stands on them as a model of its own.
local plate = Color3.fromHex("6b7d88")
local pit = Color3.fromHex("12161a")
local function field(root: Instance, x: number, y: number, w: number, h: number, title: string?, o: any?): Frame
	local base: Color3 = if o and o.color then Color3.fromHex(o.color) else plate
	local f = box(root, x, y, w, h, base)
	local shade = Instance.new("UIGradient")
	shade.Color = ColorSequence.new(Color3.new(1.0, 1.0, 1.0), Color3.new(0.84, 0.86, 0.88))
	shade.Rotation = 90
	shade.Parent = f
	box(f, 0, 0, w, 1, base:Lerp(ink.white, 0.45), 2)
	box(f, 0, h - 2, w, 2, base:Lerp(pit, 0.6), 2)
	for _, p in { { 5, 5 }, { w - 12, 5 }, { 5, h - 12 }, { w - 12, h - 12 } } do
		local screw = box(f, p[1], p[2], 7, 7, base:Lerp(pit, 0.55), 2)
		round(screw, 4)
		box(screw, 1, 3, 5, 1, base:Lerp(ink.white, 0.4), 3)
	end
	if title and title ~= "" then
		local wide = 8 * #title + 10
		box(f, 16, 12, w - 32, 1, ink.white, 2)
		local l = text(f, (w - wide) / 2, 4, wide, 15, 13, ink.white, title, middle, narrow)
		l.BackgroundTransparency, l.BackgroundColor3 = 0, base
	end
	return f
end
-- A key that glows: two lines, the lower one only when something is on.
local function key(f: Instance, x: number, y: number, w: number, h: number, name: string?, legend: string?, tone: Color3?): any
	local rim = box(f, x, y, w, h, pit, 3)
	round(rim, 3)
	ring(rim, Color3.fromHex("39434a"), 1)
	local top = text(rim, 0, 2, w, h / 2 - 1, math.min(12, h * 0.36), ink.soft, name or "", middle, narrow)
	top.ZIndex = 5
	local bar = text(rim, 2, h / 2, w - 4, h / 2 - 2, math.min(12, h * 0.36), tone or ink.green, legend or "", middle, narrow)
	bar.ZIndex = 5
	return bar
end
local function knob(f: Instance, x: number, y: number, r: number, name: string?, turned: number?, marks: number?)
	local n = marks or 7
	for i = 0, n - 1 do
		local a = math.rad(-130 + 260 * i / math.max(1, n - 1))
		local t = rod(f, 2, 5, ink.white, 3)
		at(t, x + math.sin(a) * (r + 6), y - math.cos(a) * (r + 6))
		t.Rotation = math.deg(a)
	end
	local skirt = rod(f, r * 2, r * 2, Color3.fromHex("1d2226"), 3)
	at(skirt, x, y)
	round(skirt, 99)
	local cap = rod(f, r * 1.56, r * 1.56, Color3.fromHex("d8dbd8"), 4)
	at(cap, x, y)
	round(cap, 99)
	local a = math.rad(turned or 0)
	local hand = rod(f, 3, r * 0.8, pit, 5)
	at(hand, x + math.sin(a) * r * 0.42, y - math.cos(a) * r * 0.42)
	hand.Rotation = turned or 0
	if name then
		text(f, x - 40, y + r + 8, 80, 14, 12, ink.white, name, middle, narrow)
	end
end
local function toggle(f: Instance, x: number, y: number, name: string, up: boolean)
	local foot = rod(f, 19, 19, Color3.fromHex("2a3036"), 3)
	at(foot, x, y)
	round(foot, 99)
	ring(foot, Color3.fromHex("8d989f"), 2)
	local arm = rod(f, 7, 20, Color3.fromHex("dfe3e3"), 5)
	at(arm, x, y + (if up then -8 else 8))
	round(arm, 3)
	text(f, x - 32, y + 21, 64, 13, 11, ink.white, name, middle, narrow)
end
local function digits(f: Instance, x: number, y: number, w: number, h: number, says: string, tone: Color3?): TextLabel
	local d = box(f, x, y, w, h, Color3.fromHex("07090a"), 3)
	ring(d, Color3.fromHex("3d474e"), 2)
	return text(d, 0, 0, w, h, math.min(h * 0.8, (w - 6) / math.max(3, #says) / 0.62), tone or ink.amber, says)
end
-- Keys in rows, some of them lit.
local function block(f: Instance, x: number, y: number, w: number, h: number, names: { string }, cols: number, legends: { [string]: { any } }?): { [string]: any }
	local rows = math.ceil(#names / cols)
	local kw, kh = w / cols, h / rows
	local out = {}
	for i, name in names do
		local own = legends and legends[name]
		out[name] = key(f, x + (i - 1) % cols * kw + 2, y + (i - 1) // cols * kh + 2, kw - 5, kh - 5, name, own and own[1], own and own[2])
	end
	return out
end

-- Above the heads: systems from the front to the back, lamps follow the vehicle.
function kinds.ceiling(root: Instance, w: number, h: number, o: any)
	local side = w * 0.23
	local mid = w - side * 2
	local tall = h / 5
	local keys: { any } = {}
	local function row(i: number, title: string, names: { string }, normal: string, tone: Color3)
		local f = field(root, side, (i - 1) * tall, mid, tall, title, o)
		-- A drawn line shows what feeds what.
		box(f, 24, tall * 0.4, mid - 48, 2, ink.green, 2)
		local each = (mid - 24) / #names
		for j, name in names do
			local x = 12 + (j - 1) * each
			box(f, x + each / 2 - 1, tall * 0.4, 2, tall * 0.14, ink.green, 2)
			text(f, x, tall * 0.19, each, 14, 12, ink.white, name, middle, narrow)
			table.insert(keys, { bar = key(f, x + each / 2 - 21, tall * 0.52, 42, tall * 0.34, "", ""), normal = normal, tone = tone, i = j })
		end
		return f
	end
	local fire = field(root, side, 0, mid, tall, "FIRE", o)
	for i = 1, 3 do
		local x = mid * (i - 0.5) / 3
		local guard = box(fire, x - 40, tall * 0.34, 80, tall * 0.4, Color3.fromHex("c33226"), 3)
		round(guard, 4)
		ring(guard, Color3.fromHex("7c1d14"), 2)
		text(guard, 0, 0, 80, tall * 0.4, 15, ink.white, ({ "ENG 1", "APU", "ENG 2" })[i], middle, narrow)
		text(fire, x - 40, tall * 0.78, 80, 14, 11, ink.white, "PUSH", middle, narrow)
	end
	row(2, "FUEL", { "L PUMP", "L TANK", "CROSS", "R TANK", "R PUMP" }, "ON", ink.white)
	row(3, "ELECTRIC", { "BAT 1", "GEN 1", "BUS", "GEN 2", "BAT 2" }, "ON", ink.white)
	row(4, "AIR", { "PACK 1", "ENG 1", "RAM", "ENG 2", "PACK 2" }, "ON", ink.white)
	local lights = field(root, side, 4 * tall, mid, tall, "LIGHTS AND SIGNS", o)
	for i, name in { "BEACON", "WING", "NAV", "LAND", "TAXI", "BELTS" } do
		toggle(lights, mid * (i - 0.5) / 6, tall * 0.48, name, i ~= 5)
	end
	for s = 0, 1 do
		local x = s * (w - side)
		local a = field(root, x, 0, side, tall * 1.6, if s == 0 then "NAV DATA" else "CALLS", o)
		for i = 0, 1 do
			knob(a, side * (0.3 + 0.4 * i), tall * 0.62, 15, ({ "IR 1", "IR 2", "MIC", "VOL" })[s * 2 + i + 1], -40 + 70 * i)
		end
		table.insert(keys, { bar = key(a, side / 2 - 46, tall * 1.08, 42, tall * 0.34, "", ""), normal = "ALIGN", tone = ink.white, i = 1 })
		table.insert(keys, { bar = key(a, side / 2 + 4, tall * 1.08, 42, tall * 0.34, "", ""), normal = "ON", tone = ink.cyan, i = 2 })
		local b = field(root, x, tall * 1.6, side, tall * 1.7, if s == 0 then "EVACUATE" else "CARGO HEAT", o)
		local cap = box(b, side / 2 - 17, tall * 0.4, 34, 40, Color3.fromHex("c33226"), 3)
		round(cap, 3)
		text(b, 0, tall * 0.4 + 44, side, 14, 11, ink.white, if s == 0 then "COMMAND" else "SMOKE", middle, narrow)
		toggle(b, side * 0.3, tall * 1.2, "HORN", false)
		toggle(b, side * 0.7, tall * 1.2, "TEST", true)
		local c = field(root, x, tall * 3.3, side, tall * 1.7, if s == 0 then "WIPER" else "WIPER", o)
		knob(c, side / 2, tall * 0.62, 20, "OFF  SLOW  FAST", -90, 5)
		knob(c, side / 2, tall * 1.3, 13, "RAIN", 30, 3)
	end
	return function(s: any)
		for _, k in keys do
			say(k.bar, if s.awake == false then "OFF" else k.normal, if s.awake == false then ink.amber else k.tone)
		end
	end
end

-- The computer beside the levers: a page and its keys.
function kinds.computer(root: Instance, w: number, h: number, o: any)
	field(root, 0, 0, w, h, nil, { color = "3b4750" })
	local sw, sh = w * 0.72, h * 0.42
	local glass = box(root, (w - sw) / 2, 14, sw, sh, ink.back, 3)
	ring(glass, Color3.fromHex("20272c"), 4)
	local rows = {}
	for i = 1, 6 do
		rows[i] = text(glass, 7, 2 + (i - 1) * (sh - 4) / 6, sw - 14, (sh - 4) / 6, math.min(16, sh / 7.4), if i == 1 then ink.white elseif i % 2 == 0 then ink.cyan else ink.green, "", if i == 1 then middle else left)
		for s = 0, 1 do
			local b = box(root, if s == 0 then 4 else w - (w - sw) / 2 + 7, 18 + (i - 1) * (sh - 4) / 6, (w - sw) / 2 - 12, sh / 6 - 8, pit, 3)
			round(b, 2)
			box(b, 3, sh / 12 - 5, (w - sw) / 2 - 18, 2, ink.soft, 4)
		end
	end
	local y = 14 + sh + 8
	block(root, 8, y, w - 16, h * 0.12, { "DIR", "PROG", "PERF", "INIT", "DATA", "F-PLN", "RAD", "FUEL", "ATC", "MENU" }, 5)
	y += h * 0.12 + 4
	local letters = {}
	for c in ("123ABCDE456FGHIJ789KLMNO.0/PQRST"):gmatch(".") do
		table.insert(letters, c)
	end
	local kw, kh = (w - 16) / 8, (h - y - 12) / 4
	for i, c in letters do
		local k = box(root, 8 + (i - 1) % 8 * kw + 2, y + (i - 1) // 8 * kh + 2, kw - 4, kh - 4, pit, 3)
		round(k, if (i - 1) % 8 < 3 then 9 else 3)
		text(k, 0, 0, kw - 4, kh - 4, math.min(15, kh * 0.7), ink.white, c, middle, narrow)
	end
	local pages = o.page or "FLIGHT PLAN"
	return function(s: any)
		say(rows[1], pages)
		local n = 1
		for _, p in s.places or {} do
			if p.at > (s.x or 0) and n < 6 then
				n += 1
				say(rows[n], string.format("%-9s%5.1f", string.upper(p.name):sub(1, 9), (p.at - (s.x or 0)) / 1000))
			end
		end
		for i = n + 1, 6 do
			say(rows[i], if i == 6 then string.format("FUEL %3d ALT %4d", s.fuel or 0, math.max(0, s.height or 0)) else "")
		end
	end
end

-- Behind the levers: radios, transponder, trim, printer.
function kinds.radio(root: Instance, w: number, h: number, o: any)
	local a = h * 0.3
	local lit: { [string]: any } = {}
	for s = 0, 1 do
		local f = field(root, s * w / 2, 0, w / 2, a, "RADIO " .. s + 1, o)
		digits(f, 14, 24, w * 0.19, a * 0.24, ({ "122.80", "118.35" })[s + 1])
		digits(f, w / 2 - w * 0.19 - 14, 24, w * 0.19, a * 0.24, ({ "121.50", "130.10" })[s + 1])
		block(f, 10, a * 0.5, w * 0.3, a * 0.42, { "VHF1", "VHF2", "VHF3", "NAV", "ILS", "ADF" }, 3, { VHF1 = { "ON", ink.green } })
		knob(f, w / 2 - 42, a * 0.66, 17, nil, 20)
		local g = field(root, s * w / 2, a, w / 2, h * 0.26, "AUDIO", o)
		for i = 0, 7 do
			knob(g, w / 2 * (i % 4 + 0.5) / 4, h * (if i < 4 then 0.085 else 0.18), 8, nil, i * 47 - 120, 0)
		end
	end
	local y = a + h * 0.26
	local f = field(root, 0, y, w * 0.36, h * 0.24, "FLOOD LIGHT", o)
	knob(f, w * 0.1, h * 0.115, 14, "PANEL", 60)
	knob(f, w * 0.26, h * 0.115, 14, "FLOOD", 100)
	local e = field(root, w * 0.36, y, w * 0.28, h * 0.24, "TRIM", o)
	digits(e, w * 0.05, 26, w * 0.18, h * 0.055, "0.0")
	knob(e, w * 0.14, h * 0.16, 14, nil, 0, 5)
	local t = field(root, w * 0.64, y, w * 0.36, h * 0.24, "TRANSPONDER", o)
	digits(t, w * 0.05, 24, w * 0.26, h * 0.06, "7000")
	lit = block(t, 10, h * 0.115, w * 0.36 - 20, h * 0.1, { "STBY", "AUTO", "IDENT" }, 3, { AUTO = { "ON", ink.green } })
	local z = y + h * 0.24
	local d = field(root, 0, z, w * 0.36, h - z, "CABIN DOOR", o)
	toggle(d, w * 0.18, (h - z) * 0.5, "LOCK", false)
	local slot = field(root, w * 0.36, z, w * 0.64, h - z, "PRINTER", o)
	box(slot, 20, (h - z) * 0.4, w * 0.64 - 40, 10, pit, 3)
	local paper = box(slot, 34, (h - z) * 0.4 + 5, w * 0.64 - 68, (h - z) * 0.4, Color3.fromHex("f1efe6"), 4)
	for i = 1, 3 do
		text(paper, 6, 2 + (i - 1) * 12, w * 0.64 - 80, 12, 10, pit, ({ "WIND 240 AT 12", "CLOUDS 900 M", "RUNWAY DRY" })[i], left)
	end
	return function(s: any)
		say(lit.AUTO, if s.awake == false then "" else "ON")
	end
end

-- The long panel under the windscreen, everything one sets without looking down.
function kinds.mode(root: Instance, w: number, h: number, o: any)
	field(root, 0, 0, w, h, nil, o)
	local names = { "SPEED", "HEADING", "HEIGHT", "CLIMB" }
	local cells = {}
	local each = w / 4
	for i, name in names do
		local x = (i - 1) * each
		text(root, x, 5, each, 14, 12, ink.white, name, middle, narrow)
		cells[i] = digits(root, x + 12, 21, each - 24, h * 0.27, "")
		if i < 4 then
			box(root, x + each - 1, 8, 1, h - 16, plate:Lerp(pit, 0.6), 2)
		end
	end
	local y = 21 + h * 0.27 + 6
	local bars: { [string]: any } = {}
	for i, name in if o.bare then {} else { "A/THR", "LOC", "AP 1", "AP 2", "APPR" } do
		bars[name] = key(root, w * (i - 0.5) / 5 - 22, h - 34, 44, 28, name, "")
	end
	for i = 1, if o.bare then 0 else 4 do
		knob(root, each * (i - 0.5) + 26, y + 14, 12, nil, i * 40 - 90, 0)
	end
	return function(s: any)
		-- What somebody told the autopilot stands there in white, else what is.
		local told = s.told or {}
		say(cells[1], string.format("%03d", math.clamp(told.speed or s.speed or 0, 0, 999)), if told.speed then ink.white else ink.amber)
		say(cells[2], string.format("%03d", S.rules.compass(told.heading or s.heading or 0)), if told.heading then ink.white else ink.amber)
		say(cells[3], string.format("%04d", math.clamp(told.height or s.height or 0, 0, 9999)), if told.height then ink.white else ink.amber)
		say(cells[4], string.format("%+03d", math.clamp(s.climb or 0, -99, 99)))
		if bars["A/THR"] then
			say(bars["A/THR"], if (s.throttle or 0) > 0.1 then "ON" else "")
		end
	end
end

-- Beside a window: warning lights, clock, loudspeaker, lamps of the pilot.
function kinds.side(root: Instance, w: number, h: number, o: any)
	field(root, 0, 0, w, h, nil, o)
	local size = math.min(w * 0.44, 46)
	local red = if o.bare then nil else key(root, w * 0.27 - size / 2, 12, size, size * 0.8, "MASTER", "WARN", ink.red)
	local amber = if o.bare then nil else key(root, w * 0.73 - size / 2, 12, size, size * 0.8, "MASTER", "CAUT", ink.amber)
	local r = math.min(w * 0.3, h * 0.13)
	local cy = 24 + size * 0.8 + r
	local face = rod(root, r * 2, r * 2, ink.back, 3)
	at(face, w / 2, cy)
	round(face, 99)
	ring(face, Color3.fromHex("2b3338"), 3)
	for i = 0, 11 do
		local t = rod(root, 2, 6, ink.white, 5)
		at(t, w / 2 + math.sin(i / 6 * math.pi) * (r - 6), cy - math.cos(i / 6 * math.pi) * (r - 6))
		t.Rotation = i * 30
	end
	local hand = rod(root, 2, r * 0.7, ink.amber, 6)
	local ky = cy + r + 26
	if not o.bare then
		knob(root, w * 0.27, ky + 6, 12, "ND", 20)
		knob(root, w * 0.73, ky + 6, 12, "PFD", 70)
	end
	local top = if o.bare then ky - 10 else ky + 46
	-- Holes of a loudspeaker.
	local n = 6
	local gap = math.min((w - 24) / n, (h - top - 10) / n)
	for i = 0, n * n - 1 do
		local hole = rod(root, gap * 0.5, gap * 0.5, pit, 3)
		at(hole, w / 2 + (i % n - (n - 1) / 2) * gap, top + (i // n + 0.5) * gap)
		round(hole, 99)
	end
	return function(s: any)
		local bad, warned = false, false
		for _, m in s.warnings or {} do
			bad = bad or m.tone == "red"
			warned = warned or m.tone ~= "red" and m.tone ~= "green"
		end
		if red then
			red.TextTransparency = if bad then 0 else 0.75
			amber.TextTransparency = if warned then 0 else 0.75
		end
		local a = os.clock() % 60 * 6
		at(hand, w / 2 + math.sin(math.rad(a)) * r * 0.35, cy - math.cos(math.rad(a)) * r * 0.35)
		hand.Rotation = a
	end
end

-- One field with its title, a place for keys somebody can really touch.
function kinds.plate(root: Instance, w: number, h: number, o: any)
	field(root, 0, 0, w, h, o.title, o)
	return function() end
end
-- Rows of fuses on the wall behind the seats.
function kinds.fuses(root: Instance, w: number, h: number, o: any)
	field(root, 0, 0, w, h, "CIRCUIT BREAKERS", o)
	local cols, rows = math.max(3, w // 30), math.max(2, (h - 26) // 40)
	for i = 0, cols * rows - 1 do
		local x, y = (i % cols + 0.5) * w / cols, 28 + (i // cols + 0.4) * (h - 32) / rows
		local f = rod(root, 17, 17, pit, 3)
		at(f, x, y)
		round(f, 99)
		ring(f, if i * 7 % 11 < 4 then ink.green else Color3.fromHex("a9b4ba"), 2)
		text(root, x - 14, y - 9, 28, 18, 11, ink.white, tostring(({ 3, 5, 7, 2, 10 })[i % 5 + 1]), middle, narrow).ZIndex = 5
		text(root, x - 15, y + 9, 30, 10, 8, ink.white, ({ "NAV", "COM", "FUEL", "ICE", "HYD", "APU", "FAN" })[i * 3 % 7 + 1], middle, narrow)
	end
	return function() end
end

function kinds.list(root: Instance, w: number, h: number, o: any)
	box(root, 0, 0, w, 30, Color3.fromHex("123247"), 1)
	text(root, 10, 4, w - 20, 22, 16, ink.white, o.title or "CHECKLIST", left, narrow)
	local rows = {}
	for i = 1, (h - 36) // 28 do
		local y = 36 + (i - 1) * 28
		local back = box(root, 4, y, w - 8, 25, Color3.fromHex("0d1b26"), 1)
		local tick = box(back, 6, 5, 15, 15, ink.back, 2)
		ring(tick, ink.soft, 1)
		rows[i] = { back = back, tick = tick, says = text(back, 28, 0, w - 40, 25, 14, ink.white, "", left, narrow) }
	end
	return function(s: any)
		for i, row in rows do
			local item = s.list and s.list[i]
			row.back.Visible = item ~= nil
			if item then
				row.back.BackgroundColor3 = if s.now == i then Color3.fromHex("1f5876") else Color3.fromHex("0d1b26")
				row.tick.BackgroundColor3 = if item.done then ink.green else ink.back
				say(row.says, item.text, if item.done then ink.green elseif s.now == i then ink.white else ink.soft)
			end
		end
	end
end

S.printed = { dial = true, ceiling = true, radio = true, computer = true, mode = true, side = true, fuses = true, plate = true }
function S:Make(part: BasePart, kind: string, options: any?): any
	local o = options or {}
	local draw = assert(kinds[kind], "vehicle/screens has no screen called " .. kind)
	local density: number = o.density or 150
	local w, h = math.round(part.Size.X * density), math.round(part.Size.Y * density)
	local gui = Instance.new("SurfaceGui")
	gui.Name = "Screen_" .. kind
	gui.Adornee = part
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize
	gui.CanvasSize = Vector2.new(w, h)
	gui.LightInfluence = if S.printed[kind] then 0.65 else 0
	gui.Brightness = if kind == "glass" then 1.6 else 1.15
	gui.ResetOnSpawn = false
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	local root = box(gui, 0, 0, w, h, if kind == "glass" or kind == "dial" then nil else ink.back, 0)
	root.ClipsDescendants = true
	local set = draw(root, w, h, setmetatable({ wide = part.Size.X }, { __index = o }))
	gui.Parent = o.parent or game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
	return { gui = gui, Set = set }
end
return S
