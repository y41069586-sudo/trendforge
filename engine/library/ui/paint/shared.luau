--!strict
-- Paints pictures for the interface pixel by pixel: plates of metal, paper or
-- wood, dials, levers and lamps. Pure numbers, nothing is uploaded or loaded.
local M = {}
export type Hue = { number }
export type Sheet = { w: number, h: number, px: buffer, rest: (() -> ())? }
-- A colour or a function that gives one for every point.
type Tone = any
type Box = { number }

function M.new(w: number, h: number, rest: (() -> ())?): Sheet
	return { w = w, h = h, px = buffer.create(w * h * 4), rest = rest }
end
function M.hue(hex: string): Hue
	local clean = hex:gsub("#", "")
	local out = {}
	for i = 1, 5, 2 do
		table.insert(out, (tonumber(clean:sub(i, i + 1), 16) or 0) / 255)
	end
	return out
end
function M.mix(a: Hue, b: Hue, t: number): Hue
	return { a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t }
end
local mix = M.mix
local black, white = { 0, 0, 0 }, { 1, 1, 1 }
local function smooth(a: number, b: number, v: number): number
	local t = math.clamp((v - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end
-- Lays a shape over what is there. `dist` tells how far a point is from its edge,
-- inside is negative. `soft` is the width of the edge.
function M.lay(s: Sheet, box: Box, dist: (number, number) -> number, tone: Tone, alpha: number?, soft: number?)
	local w, px, edge, most = s.w, s.px, soft or 1, alpha or 1
	local fixed: Hue? = if type(tone) == "table" then tone else nil
	local of = tone :: any
	for y = math.max(0, math.floor(box[2])), math.min(s.h - 1, math.ceil(box[4])) do
		for x = math.max(0, math.floor(box[1])), math.min(w - 1, math.ceil(box[3])) do
			local d = dist(x + 0.5, y + 0.5)
			local a = math.clamp(0.5 - d / edge, 0, 1) * most
			if a > 0.002 then
				local r, g, b
				if fixed then
					r, g, b = fixed[1], fixed[2], fixed[3]
				else
					local own
					r, g, b, own = of(x + 0.5, y + 0.5, d)
					a *= own or 1
				end
				local i = (y * w + x) * 4
				local under = buffer.readu8(px, i + 3) / 255
				local sum = a + under * (1 - a)
				if sum > 0.002 then
					local k = under * (1 - a)
					buffer.writeu8(px, i, math.clamp((r * a + buffer.readu8(px, i) / 255 * k) / sum * 255 + 0.5, 0, 255) // 1)
					buffer.writeu8(px, i + 1, math.clamp((g * a + buffer.readu8(px, i + 1) / 255 * k) / sum * 255 + 0.5, 0, 255) // 1)
					buffer.writeu8(px, i + 2, math.clamp((b * a + buffer.readu8(px, i + 2) / 255 * k) / sum * 255 + 0.5, 0, 255) // 1)
					buffer.writeu8(px, i + 3, math.clamp(sum * 255 + 0.5, 0, 255) // 1)
				end
			end
		end
		if s.rest and y % 4 == 0 then
			s.rest()
		end
	end
end
-- Shapes --------------------------------------------------------------------------
local function boxed(x0: number, y0: number, x1: number, y1: number, r: number): (number, number) -> number
	local cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
	return function(x: number, y: number)
		local dx, dy = math.abs(x - cx) - hx, math.abs(y - cy) - hy
		return math.sqrt(math.max(dx, 0) ^ 2 + math.max(dy, 0) ^ 2) + math.min(math.max(dx, dy), 0) - r
	end
end
M.boxed = boxed
local function disc(cx: number, cy: number, r: number): (number, number) -> number
	return function(x: number, y: number)
		return math.sqrt((x - cx) ^ 2 + (y - cy) ^ 2) - r
	end
end
M.disc = disc
local function line(ax: number, ay: number, bx: number, by: number, half: number): (number, number) -> number
	local vx, vy = bx - ax, by - ay
	local long = math.max(1e-6, vx * vx + vy * vy)
	return function(x: number, y: number)
		local t = math.clamp(((x - ax) * vx + (y - ay) * vy) / long, 0, 1)
		return math.sqrt((x - ax - vx * t) ^ 2 + (y - ay - vy * t) ^ 2) - half
	end
end
-- A closed shape from corners, x and y in turns.
local function poly(p: { number }): (number, number) -> number
	local n = #p // 2
	return function(x: number, y: number)
		local best, inside = math.huge, false
		local ax, ay = p[n * 2 - 1], p[n * 2]
		for i = 1, n do
			local bx, by = p[i * 2 - 1], p[i * 2]
			local vx, vy = bx - ax, by - ay
			local t = math.clamp(((x - ax) * vx + (y - ay) * vy) / math.max(1e-6, vx * vx + vy * vy), 0, 1)
			best = math.min(best, (x - ax - vx * t) ^ 2 + (y - ay - vy * t) ^ 2)
			if (ay > y) ~= (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax then
				inside = not inside
			end
			ax, ay = bx, by
		end
		return if inside then -math.sqrt(best) else math.sqrt(best)
	end
end
M.poly = poly
local function around(cx: number, cy: number, r: number): Box
	return { cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2 }
end
local function whole(s: Sheet): Box
	return { 0, 0, s.w, s.h }
end
local function grain(x: number, y: number, seed: number): number
	return math.noise(x, y, seed * 1.37 + 0.31)
end
-- A small round head with light from the upper left: rivets, screws, nails.
local function head(s: Sheet, x: number, y: number, r: number, tone: Hue)
	M.lay(s, around(x, y + 1, r + 2), disc(x + 0.6, y + 1.4, r + 0.6), black, 0.45, 2.4)
	M.lay(s, around(x, y, r), disc(x, y, r), function(px: number, py: number)
		local k = ((x - px) + (y - py)) / r * 0.32
		local c = if k > 0 then mix(tone, white, k) else mix(tone, black, -k * 1.2)
		return c[1], c[2], c[3]
	end)
end
-- Plates --------------------------------------------------------------------------
export type Look = { panel: Hue, ink: Hue, accent: Hue, second: Hue, edge: Hue, corner: number }
-- Around the plate lies room for its shadow, `slice` is how much of each side keeps
-- its size when the plate is stretched. Pictures are painted at double size.
M.room, M.side, M.slice = 16, 176, 60
type Paint = (s: Sheet, a: number, b: number, look: Look) -> ()
local function shadow(s: Sheet, a: number, b: number, r: number, much: number, down: number)
	M.lay(s, whole(s), boxed(a, a + down, b, b + down, r), black, much, 13)
end
M.plates = {
	metal = function(s: any, a: number, b: number, look: any)
		local r = math.clamp(look.corner, 3, 9) * 2 - 2
		local shape = boxed(a, a, b, b, r)
		shadow(s, a, b, r, 0.5, 4)
		local base, bare = look.panel, mix(look.panel, { 0.78, 0.8, 0.82 }, 0.62)
		M.lay(s, whole(s), shape, function(x: number, y: number, d: number)
			-- Painted sheet: brushed along, worn at its edges, light from above.
			local n = grain(x * 0.02, y * 0.55, 1) * 0.05 + grain(x * 0.06, y * 0.06, 2) * 0.05
			local c = mix(base, white, math.clamp(0.09 - (y - a) / (b - a) * 0.09 + n, 0, 1))
			local worn = smooth(0.12, 0.3, grain(x * 0.16, y * 0.16, 5) + 0.42 + d * 0.075)
			c = mix(c, bare, worn * 0.75)
			-- A rim that is bent forward.
			if d > -7 then
				local light = (if y - a < x - a and y - a < b - x then 1 elseif b - y < b - x and b - y < x - a then -1 elseif x - a < b - x then 0.45 else -0.5)
				c = if light > 0 then mix(c, white, light * 0.3 * smooth(-7, -3, d)) else mix(c, black, -light * 0.45 * smooth(-7, -3, d))
			end
			if d > -2.4 then
				c = mix(c, black, 0.72)
			end
			return c[1], c[2], c[3]
		end)
		-- One painted line, rubbed off here and there.
		local inner = boxed(a + 13, a + 13, b - 13, b - 13, math.max(2, r - 8))
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(inner(x, y)) - 1.1
		end, function(x: number, y: number)
			local c = look.accent
			return c[1], c[2], c[3], 0.25 + 0.6 * smooth(-0.25, 0.1, grain(x * 0.11, y * 0.11, 9))
		end, 0.8)
		for _, x in { a + 24, b - 24 } do
			for _, y in { a + 24, b - 24 } do
				M.lay(s, around(x, y, 11), disc(x, y, 9), base, 1, 3)
				head(s, x, y, 5.5, bare)
			end
		end
	end,
	paper = function(s: any, a: number, b: number, look: any)
		local function shape(x: number, y: number): number
			return boxed(a + 2, a + 2, b - 2, b - 2, 3)(x, y) + grain(x * 0.09, y * 0.09, 3) * 3.4 + grain(x * 0.5, y * 0.5, 4) * 1.2
		end
		shadow(s, a, b, 3, 0.42, 5)
		M.lay(s, whole(s), shape, function(x: number, y: number, d: number)
			local fibre = grain(x * 0.7, y * 0.22, 6) * 0.035 + grain(x * 0.05, y * 0.05, 7) * 0.07
			local c = mix(look.panel, if fibre > 0 then white else look.edge, math.abs(fibre))
			c = mix(c, look.edge, 0.34 * smooth(-16, 0, d) + 0.26 * smooth(-4, 0, d))
			return c[1], c[2], c[3]
		end)
	end,
	wood = function(s: any, a: number, b: number, look: any)
		local r = 7
		shadow(s, a, b, r, 0.5, 5)
		M.lay(s, whole(s), boxed(a, a, b, b, r), function(x: number, y: number, d: number)
			local row = (y - a) / ((b - a) / 3)
			local board = math.floor(row)
			local ring = grain(x * 0.012 + board * 7, y * 0.14 + grain(x * 0.03, y * 0.03, 2) * 2, 8 + board)
			local c = mix(look.panel, if ring > 0 then white else black, math.abs(ring) * 0.22)
			c = mix(c, black, 0.2 * smooth(0.25, 0.4, grain(x * 0.02, y * 0.7, 11)))
			local gap = math.abs(row - math.round(row)) * (b - a) / 3
			if gap < 2.4 and row > 0.2 and row < 2.8 then
				c = mix(c, black, 0.55)
			elseif gap < 4.4 and row > 0.2 and row < 2.8 and row > math.round(row) then
				c = mix(c, white, 0.12)
			end
			if d > -5 then
				c = if y < (a + b) / 2 then mix(c, white, 0.2) else mix(c, black, 0.3)
			end
			return c[1], c[2], c[3]
		end)
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(boxed(a, a, b, b, r)(x, y) + 1.4) - 1.6
		end, mix(look.panel, black, 0.72))
		for _, x in { a + 18, b - 18 } do
			for _, y in { a + 24, b - 24 } do
				head(s, x, y, 4, { 0.42, 0.4, 0.38 })
			end
		end
	end,
	toy = function(s: any, a: number, b: number, look: any)
		local r = math.clamp(look.corner, 6, 18) * 2
		shadow(s, a, b, r, 0.4, 6)
		local dark = mix(look.panel, black, 0.62)
		M.lay(s, whole(s), boxed(a, a, b, b, r), dark)
		-- A thick moulded rim, brighter on top, then the window itself.
		M.lay(s, whole(s), boxed(a + 5, a + 5, b - 5, b - 7, r - 5), function(_: number, y: number)
			local t = (y - a) / (b - a)
			local c = mix(mix(look.panel, white, 0.42), mix(look.panel, black, 0.22), smooth(0.05, 0.95, t))
			return c[1], c[2], c[3]
		end)
		M.lay(s, whole(s), boxed(a + 12, a + 12, b - 12, b - 14, r - 11), function(_: number, y: number, d: number)
			local t = (y - a) / (b - a)
			local c = mix(mix(look.panel, white, 0.07), mix(look.panel, black, 0.12), t)
			-- The rim throws a shadow into the window.
			c = mix(c, black, 0.32 * smooth(-9, 0, d) * (1 - t * 0.7))
			return c[1], c[2], c[3]
		end)
		M.lay(s, whole(s), boxed(a + 24, a + 7, a + 58, a + 10, 1.5), white, 0.75, 1.6)
		M.lay(s, whole(s), boxed(a + 13, a + 7, a + 19, a + 10, 1.5), white, 0.75, 1.6)
	end,
	glass = function(s: any, a: number, b: number, look: any)
		local r = math.clamp(look.corner, 0, 8) * 2
		local shape = boxed(a, a, b, b, r)
		M.lay(s, whole(s), shape, look.accent, 0.34, 15)
		-- Cleared again inside, so the glow only lies around it.
		for y = 0, s.h - 1 do
			for x = 0, s.w - 1 do
				if shape(x + 0.5, y + 0.5) < -0.5 then
					buffer.writeu8(s.px, (y * s.w + x) * 4 + 3, 0)
				end
			end
		end
		M.lay(s, whole(s), shape, function(_: number, y: number, d: number)
			local c = mix(look.panel, look.accent, 0.1 * smooth(-26, 0, d) + 0.07 * (1 - (y - a) / (b - a)))
			return c[1], c[2], c[3], if y // 2 % 3 == 0 then 0.74 else 0.82
		end)
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(shape(x, y) + 1) - 0.8
		end, look.accent, 0.55)
		-- Bright corners hold the pane.
		M.lay(s, whole(s), function(x: number, y: number)
			local cx, cy = math.min(x - a, b - x), math.min(y - a, b - y)
			return if cx < 28 and cy < 28 then math.abs(shape(x, y) + 2) - 2.2 else 9
		end, mix(look.accent, white, 0.35))
	end,
	cloth = function(s: any, a: number, b: number, look: any)
		local r = math.clamp(look.corner, 5, 14) * 2
		shadow(s, a, b, r, 0.32, 5)
		M.lay(s, whole(s), boxed(a, a, b, b, r), function(x: number, y: number, d: number)
			local weave = math.sin(x * 1.55) * math.sin(y * 1.55) * 0.028 + grain(x * 0.05, y * 0.05, 3) * 0.05
			local c = mix(look.panel, if weave > 0 then white else black, math.abs(weave))
			c = mix(c, black, 0.16 * smooth(-5, 0, d))
			return c[1], c[2], c[3]
		end)
		-- The hem: pressed down where the thread runs.
		local seam = boxed(a + 11, a + 11, b - 11, b - 11, math.max(3, r - 9))
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(seam(x, y)) - 2.4
		end, black, 0.1, 2)
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(seam(x, y)) - 1
		end, look.second, 0.5)
	end,
} :: { [string]: Paint }
function M.plate(kind: string, look: Look, rest: (() -> ())?): Sheet
	local s = M.new(M.side, M.side, rest)
	M.plates[kind](s, M.room, M.side - M.room, look)
	return s
end
-- A key without colour, tinted later. The lower edge stays dark.
M.keySide, M.keySlice = 72, 26
function M.key(kind: string, corner: number, rest: (() -> ())?): Sheet
	local n: number = M.keySide
	local s = M.new(n, n, rest)
	local r = math.clamp(corner, if kind == "toy" then 6 else 2, 12) * 2 - 1
	M.lay(s, whole(s), boxed(0, 0, n, n, r), function(x: number, y: number, d: number)
		local t = y / n
		local v = 0.98 - t * (if kind == "toy" then 0.12 else 0.2)
		if kind == "metal" then
			v += grain(x * 0.03, y * 0.6, 4) * 0.07 - 0.35 * smooth(0.18, 0.34, grain(x * 0.18, y * 0.18, 5) + 0.3 + d * 0.09)
		elseif kind == "wood" then
			v += grain(x * 0.02, y * 0.35, 4) * 0.2 - 0.06
		elseif kind == "paper" or kind == "cloth" then
			v += grain(x * 0.3, y * 0.3, 4) * 0.08 - 0.03
		end
		if d > -3.2 then
			v = if t < 0.5 then math.min(1, v + 0.12) else v * 0.66
		end
		if d > -1.4 then
			v *= 0.4
		end
		if kind == "toy" and t > 0.1 and t < 0.44 and d < -6 then
			v = math.min(1, v + 0.1)
		end
		v = math.clamp(v, 0, 1)
		return v, v, v
	end)
	return s
end
-- Instruments ---------------------------------------------------------------------
local function steel(x: number, y: number, cx: number, cy: number): number
	-- Turned metal is bright where it faces the light and once more across from it.
	local turn = math.atan2(y - cy, x - cx)
	return 0.42 + 0.3 * math.cos((turn + 2.3) * 2) + 0.12 * math.cos((turn + 2.3) * 5)
end
local function ring(s: Sheet, cx: number, cy: number, outer: number, inner: number, tint: Hue)
	M.lay(s, around(cx, cy + 3, outer + 4), disc(cx, cy + 3, outer), black, 0.5, 6)
	M.lay(s, around(cx, cy, outer), disc(cx, cy, outer), function(x: number, y: number, d: number)
		local v = steel(x, y, cx, cy) * (if d > -2 then 0.35 else 1)
		local c = mix(tint, white, math.clamp(v, 0, 1) * 0.75)
		c = mix(c, black, math.clamp(0.55 - v, 0, 0.8))
		return c[1], c[2], c[3]
	end)
	M.lay(s, around(cx, cy, inner + 2), disc(cx, cy, inner + 1.5), black, 0.85, 2)
end
export type Zone = { from: number, to: number, color: Hue }
-- Degrees around the dial for a share of its scale, 0 is up.
function M.angle(share: number): number
	return -128 + 256 * math.clamp(share, 0, 1)
end
-- The face of a round instrument: ring, scale and coloured arcs. No numbers.
function M.dial(n: number, big: number, small: number, zones: { Zone }, tint: Hue, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local inner = c * 0.83
	ring(s, c, c, c - 5, inner, tint)
	M.lay(s, around(c, c, inner), disc(c, c, inner), function(_: number, y: number, d: number)
		local v = 0.075 + 0.05 * (1 - (y - c + inner) / (2 * inner)) + 0.05 * smooth(-3, -26, d) * 0.6
		return v, v * 1.03, v * 1.12
	end)
	for _, z in zones do
		local from, to = math.rad(M.angle(z.from)), math.rad(M.angle(z.to))
		M.lay(s, whole(s), function(x: number, y: number)
			local turn = math.atan2(x - c, c - y)
			local far = math.sqrt((x - c) ^ 2 + (y - c) ^ 2)
			return math.max(math.abs(far - inner * 0.9) - inner * 0.045, (from - turn) * far, (turn - to) * far)
		end, z.color)
	end
	for i = 0, big * small do
		local turn = math.rad(M.angle(i / (big * small)))
		local main = i % small == 0
		local out, into = inner * 0.86, inner * (if main then 0.7 else 0.78)
		local sx, sy = math.sin(turn), -math.cos(turn)
		M.lay(
			s,
			{ c - inner, c - inner, c + inner, c + inner },
			line(c + sx * into, c + sy * into, c + sx * out, c + sy * out, n * (if main then 0.0085 else 0.004)),
			{ 0.95, 0.94, 0.88 },
			if main then 1 else 0.7
		)
	end
	return s
end
-- Points up in the middle of its picture, so it turns around the hub.
function M.needle(n: number, color: Hue, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local long, tail = c * 0.68, c * 0.2
	local shape = poly({ c - n * 0.006, c - long, c + n * 0.006, c - long, c + n * 0.021, c + tail, c - n * 0.021, c + tail })
	M.lay(s, { c - 12, c - long, c + 14, c + tail + 6 }, function(x: number, y: number)
		return shape(x - 2, y - 3)
	end, black, 0.4, 4)
	M.lay(s, { c - 12, c - long - 2, c + 12, c + tail + 2 }, shape, function(x: number)
		local k = if x < c then mix(color, white, 0.25) else mix(color, black, 0.12)
		return k[1], k[2], k[3]
	end, 1, 1.2)
	head(s, c, c, n * 0.055, { 0.3, 0.31, 0.34 })
	return s
end
-- Light that lies on the glass over an instrument.
function M.shine(n: number, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local inner = c * 0.81
	M.lay(s, around(c, c, inner), disc(c, c, inner), function(x: number, y: number)
		local arc = math.sqrt((x - c * 0.9) ^ 2 + (y - c * 2.02) ^ 2) - c * 1.28
		return 1, 1, 1, 0.13 * smooth(0, 5, arc) * (1 - smooth(0, c * 0.5, arc) * 0.75)
	end)
	return s
end
-- Earth and sky the way a plane sees them, in a round window with its ring.
function M.horizon(s: Sheet, pitch: number, roll: number, tint: Hue)
	local n = s.w
	local c = n / 2
	local inner = c * 0.83
	if not (s :: any).framed then
		(s :: any).framed = true
		ring(s, c, c, c - 5, inner, tint)
	end
	local sr, cr = math.sin(math.rad(roll)), math.cos(math.rad(roll))
	local px, step = s.px, inner / 26
	for y = math.floor(c - inner), math.ceil(c + inner) do
		for x = math.floor(c - inner), math.ceil(c + inner) do
			local dx, dy = x + 0.5 - c, y + 0.5 - c
			local far = dx * dx + dy * dy
			if far < inner * inner then
				-- Straight in the plane, tilted outside of it.
				local across, up = dx * cr - dy * sr, -dx * sr - dy * cr
				local high = up + pitch * step
				local r, g, b
				if high > 0 then
					local t = math.min(1, high / inner)
					r, g, b = 0.45 - 0.31 * t, 0.74 - 0.31 * t, 0.94 - 0.16 * t
				else
					local t = math.min(1, -high / inner)
					r, g, b = 0.62 - 0.27 * t, 0.42 - 0.2 * t, 0.22 - 0.1 * t
				end
				local mark = high / (step * 5)
				local line_ = math.abs(mark - math.round(mark)) * step * 5
				local wide = if math.round(mark) == 0 then n else inner * (if math.round(mark) % 2 == 0 then 0.34 else 0.18)
				if math.abs(across) < wide and math.abs(mark) < 5 then
					local a = math.clamp(1.6 - line_, 0, 1) * (if math.round(mark) == 0 then 1 else 0.75)
					r, g, b = r + (1 - r) * a, g + (0.98 - g) * a, b + (0.92 - b) * a
				end
				-- The rim shades the edge of the window.
				local dim = 1 - 0.5 * smooth(inner * 0.84, inner, math.sqrt(far))
				local i = (y * n + x) * 4
				buffer.writeu8(px, i, math.clamp(r * dim * 255, 0, 255) // 1)
				buffer.writeu8(px, i + 1, math.clamp(g * dim * 255, 0, 255) // 1)
				buffer.writeu8(px, i + 2, math.clamp(b * dim * 255, 0, 255) // 1)
				buffer.writeu8(px, i + 3, 255)
			end
		end
	end
	-- The own wings never move.
	local gold = { 1, 0.78, 0.24 }
	local thick = n * 0.013
	for _, side in { -1, 1 } do
		for _, part in { { 0.24, 0, 0.56, 0 }, { 0.24, 0, 0.24, 0.12 } } do
			local shape = line(c + side * part[1] * inner, c + part[2] * inner, c + side * part[3] * inner, c + part[4] * inner, thick)
			local box = { c - inner * 0.6, c - 6, c + inner * 0.6, c + inner * 0.16 }
			M.lay(s, box, function(x: number, y: number)
				return shape(x, y) - 1.4
			end, black, 0.6)
			M.lay(s, box, shape, gold)
		end
	end
	M.lay(s, around(c, c, thick * 1.6), disc(c, c, thick * 1.5), gold)
end
-- A slot in a plate with marks beside it, in which a lever runs.
function M.slot(w: number, h: number, notches: number, rest: (() -> ())?): Sheet
	local s = M.new(w, h, rest)
	local c = w / 2
	M.lay(s, whole(s), boxed(c - 9, 6, c + 9, h - 4, 8), white, 0.16, 2)
	M.lay(s, whole(s), boxed(c - 9, 4, c + 9, h - 6, 8), function(x: number)
		local v = 0.03 + 0.06 * math.clamp((x - c + 9) / 18, 0, 1)
		return v, v, v * 1.1
	end)
	for i = 0, notches - 1 do
		local y = 14 + (h - 30) * i / math.max(1, notches - 1)
		for _, side in { -1, 1 } do
			M.lay(s, whole(s), line(c + side * 14, y, c + side * 21, y, 1.1), { 0.95, 0.94, 0.88 }, 0.75)
		end
	end
	return s
end
-- What a hand takes hold of: a round ball, a bar, a wheel or a wing.
function M.grip(n: number, kind: string, color: Hue, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local function lit(cx: number, cy: number, r: number): Tone
		return function(x: number, y: number)
			local k = ((cx - x) * 0.6 + (cy - y)) / r * 0.42
			local out = if k > 0 then mix(color, white, k) else mix(color, black, -k * 1.15)
			local spot = 1 - smooth(0, r * 0.3, math.sqrt((x - cx + r * 0.32) ^ 2 + (y - cy + r * 0.42) ^ 2))
			out = mix(out, white, spot * 0.7)
			return out[1], out[2], out[3]
		end
	end
	if kind == "ball" then
		local r = c * 0.78
		M.lay(s, whole(s), disc(c + 1, c + 5, r), black, 0.5, 8)
		M.lay(s, whole(s), disc(c, c, r), mix(color, black, 0.7))
		M.lay(s, whole(s), disc(c, c, r - 2), lit(c, c, r))
	elseif kind == "wheel" then
		local r = c * 0.78
		M.lay(s, whole(s), disc(c + 1, c + 5, r), black, 0.5, 8)
		M.lay(s, whole(s), disc(c, c, r), function(x: number, y: number, d: number)
			local v = 0.1 + 0.13 * math.clamp((c - y) / r + 0.4, 0, 1) + (if d > -5 and math.sin(math.atan2(y - c, x - c) * 22) > 0 then 0.06 else 0)
			return v, v, v * 1.05
		end)
		M.lay(s, whole(s), disc(c, c, r * 0.52), lit(c, c, r * 0.52))
		head(s, c, c, r * 0.15, { 0.5, 0.5, 0.52 })
	else
		local hx, hy = c * 0.84, if kind == "wing" then c * 0.3 else c * 0.42
		local shape = if kind == "wing"
			then poly({ c - hx, c - hy * 0.4, c - hx * 0.4, c - hy, c + hx * 0.4, c - hy, c + hx, c - hy * 0.4, c + hx, c + hy * 0.7, c + hx * 0.6, c + hy, c - hx * 0.6, c + hy, c - hx, c + hy * 0.7 })
			else boxed(c - hx, c - hy, c + hx, c + hy, hy * 0.55)
		M.lay(s, whole(s), function(x: number, y: number)
			return shape(x - 1, y - 5)
		end, black, 0.5, 8)
		M.lay(s, whole(s), shape, mix(color, black, 0.7))
		M.lay(s, whole(s), function(x: number, y: number)
			return shape(x, y) + 2
		end, function(x: number, y: number)
			local k = (c - y) / hy * 0.34 + (if math.abs(y - c) < hy * 0.55 and x // 5 % 2 == 0 then -0.07 else 0)
			local out = if k > 0 then mix(color, white, k) else mix(color, black, -k)
			return out[1], out[2], out[3]
		end)
	end
	return s
end
-- A small light behind coloured glass, off or burning.
function M.lamp(n: number, color: Hue, on: boolean, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local r = c * 0.5
	if on then
		M.lay(s, whole(s), disc(c, c, c * 0.72), color, 0.55, c * 0.56)
	end
	M.lay(s, around(c, c, r + 4), disc(c, c, r + 3.4), function(x: number, y: number)
		local v = math.clamp(steel(x, y, c, c), 0.08, 0.85)
		return v, v, v
	end)
	local glass = if on then mix(color, white, 0.2) else mix(color, black, 0.72)
	M.lay(s, around(c, c, r), disc(c, c, r), function(x: number, y: number)
		local far = math.sqrt((x - c) ^ 2 + (y - c) ^ 2) / r
		local out = mix(glass, if on then color else black, far * (if on then 0.7 else 0.35))
		local spot = 1 - smooth(0, r * 0.42, math.sqrt((x - c + r * 0.3) ^ 2 + (y - c + r * 0.38) ^ 2))
		out = mix(out, white, spot * (if on then 0.85 else 0.35))
		return out[1], out[2], out[3]
	end)
	return s
end
-- Signs ---------------------------------------------------------------------------
type Sign = (s: Sheet, c: number, u: number, tone: Hue, hole: Hue) -> ()
local function shapes(s: Sheet, c: number, u: number, list: { { number } }, tone: Hue)
	for _, p in list do
		local out = {}
		for i, v in p do
			out[i] = c + v * u
		end
		M.lay(s, whole(s), poly(out), tone)
	end
end
-- What can be shown in a badge, drawn around the middle, about two units wide.
M.signs = {
	drop = function(s: any, c: number, u: number, tone: any)
		shapes(s, c, u, { { 0, -0.95, 0.36, -0.3, 0.55, 0.12, -0.55, 0.12, -0.36, -0.3 } }, tone)
		M.lay(s, whole(s), disc(c, c + 0.24 * u, 0.58 * u), tone)
	end,
	flame = function(s: any, c: number, u: number, tone: any, hole: any)
		shapes(s, c, u, { { 0.08, -1, 0.5, -0.4, 0.66, 0.1, 0.56, 0.55, 0.25, 0.86, -0.25, 0.86, -0.56, 0.55, -0.66, 0.05, -0.42, -0.42, -0.24, -0.1, -0.08, -0.45 } }, tone)
		shapes(s, c, u, { { 0.05, -0.05, 0.28, 0.36, 0.18, 0.72, -0.18, 0.72, -0.28, 0.36 } }, hole)
	end,
	wind = function(s: any, c: number, u: number, tone: any)
		for i, row in { { -0.42, 0.55 }, { 0, 0.85 }, { 0.42, 0.45 } } do
			M.lay(s, whole(s), line(c - 0.8 * u, c + row[1] * u, c + (row[2] - 0.12 * i) * u, c + row[1] * u, 0.1 * u), tone)
		end
		M.lay(s, whole(s), function(x: number, y: number)
			return if x > c + 0.72 * u or y < c then math.abs(disc(c + 0.7 * u, c - 0.24 * u, 0.24 * u)(x, y)) - 0.1 * u else 9
		end, tone)
	end,
	wrench = function(s: any, c: number, u: number, tone: any, hole: any)
		M.lay(s, whole(s), line(c - 0.5 * u, c + 0.6 * u, c + 0.3 * u, c - 0.35 * u, 0.2 * u), tone)
		M.lay(s, whole(s), disc(c + 0.42 * u, c - 0.45 * u, 0.44 * u), tone)
		shapes(s, c, u, { { 0.4, -0.62, 0.72, -1.05, 1.05, -0.7, 0.62, -0.38 } }, hole)
		M.lay(s, whole(s), disc(c - 0.5 * u, c + 0.6 * u, 0.09 * u), hole)
	end,
	bolt = function(s: any, c: number, u: number, tone: any)
		shapes(s, c, u, { { 0.22, -1, -0.55, 0.16, -0.06, 0.16, -0.24, 1, 0.58, -0.22, 0.08, -0.22 } }, tone)
	end,
	alert = function(s: any, c: number, u: number, tone: any)
		shapes(s, c, u, { { -0.19, -0.9, 0.19, -0.9, 0.11, 0.3, -0.11, 0.3 } }, tone)
		M.lay(s, whole(s), disc(c, c + 0.68 * u, 0.18 * u), tone)
	end,
	smoke = function(s: any, c: number, u: number, tone: any)
		for _, p in { { -0.4, 0.3, 0.38 }, { 0.36, 0.34, 0.42 }, { 0, -0.12, 0.5 }, { 0.36, -0.55, 0.28 } } do
			M.lay(s, whole(s), disc(c + p[1] * u, c + p[2] * u, p[3] * u), tone)
		end
	end,
	flag = function(s: any, c: number, u: number, tone: any)
		M.lay(s, whole(s), line(c - 0.5 * u, c - 0.85 * u, c - 0.5 * u, c + 0.9 * u, 0.1 * u), tone)
		shapes(s, c, u, { { -0.42, -0.85, 0.8, -0.42, -0.42, 0.08 } }, tone)
	end,
	plane = function(s: any, c: number, u: number, tone: any)
		-- Flies to the right, the way a route is read.
		M.lay(s, whole(s), line(c - 0.75 * u, c, c + 0.75 * u, c, 0.17 * u), tone)
		shapes(s, c, u, { { 0.3, -0.08, -0.12, -0.95, -0.38, -0.95, -0.16, 0, -0.38, 0.95, -0.12, 0.95, 0.3, 0.08 }, { -0.5, 0, -0.72, -0.42, -0.92, -0.42, -0.82, 0, -0.92, 0.42, -0.72, 0.42 } }, tone)
	end,
	check = function(s: any, c: number, u: number, tone: any)
		M.lay(s, whole(s), line(c - 0.6 * u, c + 0.05 * u, c - 0.15 * u, c + 0.5 * u, 0.15 * u), tone)
		M.lay(s, whole(s), line(c - 0.15 * u, c + 0.5 * u, c + 0.65 * u, c - 0.5 * u, 0.15 * u), tone)
	end,
	star = function(s: any, c: number, u: number, tone: any)
		local p = {}
		for i = 0, 9 do
			local r = if i % 2 == 0 then 1 else 0.44
			table.insert(p, math.sin(i * math.pi / 5) * r)
			table.insert(p, -math.cos(i * math.pi / 5) * r)
		end
		shapes(s, c, u, { p }, tone)
	end,
} :: { [string]: Sign }
-- A round badge with a sign. The ring around it fills with `share`.
function M.badge(n: number, sign: string, share: number, color: Hue, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local r = c * 0.86
	M.lay(s, whole(s), disc(c, c + 2, r), black, 0.45, 6)
	M.lay(s, whole(s), disc(c, c, r), { 0.09, 0.09, 0.1 })
	M.lay(s, whole(s), function(x: number, y: number)
		return math.abs(disc(c, c, r * 0.86)(x, y)) - r * 0.085
	end, function(x: number, y: number)
		local turn = (math.atan2(x - c, c - y) / (2 * math.pi)) % 1
		if turn < share then
			return color[1], color[2], color[3]
		end
		return 0.26, 0.26, 0.28
	end)
	M.lay(s, whole(s), disc(c, c, r * 0.68), color)
	M.lay(s, whole(s), disc(c, c + r * 0.1, r * 0.64), mix(color, black, 0.1))
	local draw = M.signs[sign] or M.signs.alert
	draw(s, c, r * 0.4, white, mix(color, black, 0.1))
	return s
end
-- Only the sign, with a dark line around it so it can be seen on anything.
function M.mark(n: number, sign: string, color: Hue, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c, u = n / 2, n * 0.4
	local draw = M.signs[sign] or M.signs.alert
	for i = 0, 7 do
		local turn = i * math.pi / 4
		-- The same sign a little aside in all directions makes the line.
		local under = M.new(n, n, rest)
		draw(under, c, u, black, black)
		local dx, dy = math.round(math.cos(turn) * n * 0.045), math.round(math.sin(turn) * n * 0.045)
		for y = 0, n - 1 do
			for x = 0, n - 1 do
				local fx, fy = x - dx, y - dy
				if fx >= 0 and fy >= 0 and fx < n and fy < n then
					local a = buffer.readu8(under.px, (fy * n + fx) * 4 + 3)
					local at = (y * n + x) * 4 + 3
					if a > buffer.readu8(s.px, at) then
						buffer.writeu8(s.px, at, a)
					end
				end
			end
		end
	end
	draw(s, c, u, color, black)
	return s
end
-- A star of tin that was pressed, or only its empty place.
function M.star(n: number, color: Hue, won: boolean, rest: (() -> ())?): Sheet
	local s = M.new(n, n, rest)
	local c = n / 2
	local p = {}
	for i = 0, 9 do
		local r = (if i % 2 == 0 then 0.9 else 0.46) * c
		table.insert(p, c + math.sin(i * math.pi / 5) * r)
		table.insert(p, c * 1.04 - math.cos(i * math.pi / 5) * r)
	end
	local shape = poly(p)
	if not won then
		M.lay(s, whole(s), shape, black, 0.42)
		M.lay(s, whole(s), function(x: number, y: number)
			return math.abs(shape(x, y)) - 1
		end, white, 0.16)
		return s
	end
	M.lay(s, whole(s), function(x: number, y: number)
		return shape(x, y - 4) - 1
	end, black, 0.5, 6)
	M.lay(s, whole(s), function(x: number, y: number)
		return shape(x, y) - 2.5
	end, mix(color, black, 0.62))
	M.lay(s, whole(s), shape, function(x: number, y: number)
		-- Every point has a bright and a dark side.
		local turn = math.atan2(x - c, c * 1.04 - y) / (math.pi / 5)
		local k = if (turn // 1) % 2 == 0 then -0.13 else 0.24
		local out = if k > 0 then mix(color, white, k) else mix(color, black, -k)
		return out[1], out[2], out[3]
	end)
	return s
end
-- A vehicle or a room from above, painted from the parts it is made of.
export type Slab = { x: number, z: number, wide: number, deep: number, turn: number, y: number, color: Hue, gone: boolean? }
-- How large such a plan is drawn and which place lies in its middle.
function M.scale(w: number, h: number, slabs: { Slab }): (number, number, number)
	local lo, hi = { math.huge, math.huge }, { -math.huge, -math.huge }
	for _, b in slabs do
		local ax = math.abs(math.cos(b.turn)) * b.wide / 2 + math.abs(math.sin(b.turn)) * b.deep / 2
		local az = math.abs(math.sin(b.turn)) * b.wide / 2 + math.abs(math.cos(b.turn)) * b.deep / 2
		lo[1], lo[2] = math.min(lo[1], b.x - ax), math.min(lo[2], b.z - az)
		hi[1], hi[2] = math.max(hi[1], b.x + ax), math.max(hi[2], b.z + az)
	end
	if #slabs == 0 then
		return 1, 0, 0
	end
	local k = math.min((w - 12) / math.max(1, hi[1] - lo[1]), (h - 12) / math.max(1, hi[2] - lo[2]))
	return k, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2
end
function M.plan(w: number, h: number, slabs: { Slab }, line_: Hue, rest: (() -> ())?): Sheet
	local k, mx, mz = M.scale(w, h, slabs)
	local s = M.new(w, h, rest)
	local sorted = table.clone(slabs)
	table.sort(sorted, function(a: any, b: any)
		return a.y < b.y
	end)
	local function place(b: Slab, more: number): (Box, (number, number) -> number)
		local cx, cy = w / 2 + (b.x - mx) * k, h / 2 + (b.z - mz) * k
		local co, si = math.cos(b.turn), math.sin(b.turn)
		local hx, hy = b.wide * k / 2 + more, b.deep * k / 2 + more
		local reach = math.sqrt(hx * hx + hy * hy)
		return { cx - reach, cy - reach, cx + reach, cy + reach }, function(x: number, y: number)
			local dx, dy = x - cx, y - cy
			local u, v = math.abs(dx * co - dy * si) - hx, math.abs(dx * si + dy * co) - hy
			return math.max(u, v)
		end
	end
	-- One line around everything, then each part in its own colour.
	for _, b in sorted do
		if not b.gone then
			local box, shape = place(b, 2.4)
			M.lay(s, box, shape, line_)
		end
	end
	for _, b in sorted do
		local box, shape = place(b, 0)
		if b.gone then
			M.lay(s, box, shape, function(x: number, y: number)
				return 0.93, 0.28, 0.2, if (x + y) // 4 % 2 == 0 then 0.75 else 0.14
			end)
		else
			M.lay(s, box, shape, function(_: number, _: number, d: number)
				local c = if d > -1.6 then mix(b.color, black, 0.22) else b.color
				return c[1], c[2], c[3]
			end)
		end
	end
	return s
end
return M
