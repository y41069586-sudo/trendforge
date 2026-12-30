--!strict
-- What lies on the way of a vehicle that stands still. Pure numbers.
local M = {}
M.long = 700
export type Leg = {
	from: number, ground: string, material: string, sky: string, haze: number, clock: number,
	models: { string }, each: number, clouds: number, storm: boolean,
	relief: string?, cover: number?,
}
export type Strip = { name: string, kind: string, at: number, length: number, width: number }
-- Repeatable numbers, so everybody on board sees the same land.
function M.dice(seed: number): () -> number
	local v = (seed * 7919 + 104729) % 2147483647
	return function()
		v = (v * 48271) % 2147483647
		return v / 2147483647
	end
end
function M.leg(legs: { Leg }, share: number): number
	local best = 1
	for i, l in legs do
		if share >= l.from and l.from >= legs[best].from then
			best = i
		end
	end
	return best
end
-- Which pieces of the way exist: a little behind, the rest ahead.
function M.near(x: number, count: number): (number, number)
	local here = math.floor(x / M.long)
	return here - 1, here - 2 + count
end
-- How far left and right nothing may stand between two points of the way.
function M.clear(strips: { Strip }, from: number, to: number): number
	local wide = 34
	for _, s in strips do
		if to > s.at - 900 and from < s.at + s.length + 300 then
			wide = math.max(wide, s.width / 2 + 26)
		end
	end
	return wide
end
export type Thing = { x: number, side: number, y: number, turn: number, scale: number, pick: number }
-- Things on one piece: close ones small, far ones large, none in the way.
function M.things(index: number, leg: Leg, strips: { Strip }): { Thing }
	local out: { Thing } = {}
	if #leg.models == 0 then
		return out
	end
	local roll = M.dice(index * 31 + 7)
	local from = index * M.long
	local free = M.clear(strips, from, from + M.long)
	for i = 1, leg.each do
		local far = roll() ^ 1.7
		table.insert(out, {
			x = from + (i - 0.3 - 0.4 * roll()) / leg.each * M.long,
			side = (if i % 2 == 0 then 1 else -1) * (free + 14 + far * 820),
			y = 0,
			turn = roll() * 360,
			scale = 0.9 + 0.5 * roll() + far * 2.2,
			pick = (i + index) % #leg.models + 1,
		})
	end
	return out
end
-- Where a boat finds open water: from its place outwards, nil where there is none.
function M.afloat(high: (side: number) -> number, side: number): number?
	local way = if side < 0 then -1 else 1
	for step = 0, 12 do
		local at = side + way * step * 110
		if math.max(high(at), high(at + 60), high(at - 60)) < -4 then
			return at
		end
	end
	return nil
end
function M.clouds(index: number, leg: Leg, layer: number?): { Thing }
	local out: { Thing } = {}
	local roll = M.dice(index * 53 + 11)
	for i = 1, leg.clouds do
		table.insert(out, {
			x = (index + roll()) * M.long,
			side = (if i % 2 == 0 then 1 else -1) * (70 + roll() * 760),
			y = 130 + roll() * 330,
			turn = roll() * 40 - 20,
			scale = 0.8 + roll() * 1.6,
			pick = i % 3 + 1,
		})
	end
	-- The layer: heads in groups with blue between them, small ones at the edges.
	local cover = leg.cover or 0
	if layer and layer > 0 and cover > 0.05 then
		for i = 1, math.round(8 + cover * 26) do
			local x, side = (index + roll()) * M.long, (roll() * 2 - 1) * 2300
			local n = math.noise(x / 620, side / 620, 5.1) + (cover - 0.5) * 1.1
			local big = 1.1 + roll() * 1.3 + math.max(0, n) * 2.2
			if n > -0.16 then
				table.insert(out, { x = x, side = side, y = layer + big * 7 + roll() * 20, turn = roll() * 360, scale = big, pick = i % 4 + 1 })
			end
		end
	end
	return out
end
-- Land with a shape ---------------------------------------------------------------
type Hue = { number }
export type Sheet = { at: { number }, normal: { number }, color: { number }, faces: { number } }
local function smooth(a: number, b: number, v: number): number
	local t = math.clamp((v - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end
local function mix(a: Hue, b: Hue, t: number): Hue
	return { a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t }
end
function M.hue(hex: string): Hue
	local clean = hex:gsub("#", "")
	local out = {}
	for i = 1, 5, 2 do
		table.insert(out, (tonumber(clean:sub(i, i + 1), 16) or 0) / 255)
	end
	return out
end
-- Several waves of noise on top of each other, about -1 to 1.
local function rough(x: number, z: number, waves: number): number
	local sum, high, wide = 0, 1, 1
	for i = 1, waves do
		sum += math.noise(x * wide + i * 17.3, z * wide - i * 9.1, i * 3.7) * high
		high *= 0.5
		wide *= 2.07
	end
	return sum
end
-- Sharp crests with wide valleys, 0 to 1.
local function crest(x: number, z: number): number
	local sum, high, wide, last = 0, 0.56, 1, 1
	for i = 1, 5 do
		local n = 1 - math.abs(math.noise(x * wide + i * 31.7, z * wide + i * 5.9, 2.3) * 2)
		n = math.clamp(n, 0, 1) ^ 2 * last
		sum += n * high
		last = math.clamp(n * 1.6, 0.25, 1)
		high *= 0.5
		wide *= 2.1
	end
	return sum
end
M.reliefs = {
	flat = function(x: number, z: number): number
		return 5 + rough(x / 620, z / 620, 3) * 9
	end,
	dunes = function(x: number, z: number): number
		-- Steep on one side like sand the wind has carried.
		local bend = rough(x / 900, z / 900, 2) * 2.4
		local wave = (x / 210 + z / 330 + bend) % 1
		local dune = if wave < 0.72 then smooth(0, 0.72, wave) else 1 - smooth(0.72, 1, wave)
		return 4 + dune * (16 + 26 * math.clamp(rough(x / 1500, z / 1500, 2) + 0.4, 0, 1))
	end,
	hills = function(x: number, z: number): number
		return 26 + rough(x / 760, z / 760, 4) * 66
	end,
	mountains = function(x: number, z: number): number
		local wide = math.clamp(rough(x / 2600, z / 2600, 2) * 0.8 + 0.85, 0.45, 1.15)
		return 12 + crest(x / 1250, z / 1250) ^ 1.35 * 780 * wide + rough(x / 160, z / 160, 2) * 9
	end,
	mesas = function(x: number, z: number): number
		-- Tables of rock with steps in their walls.
		local n = rough(x / 780, z / 780, 3) + rough(x / 130, z / 130, 2) * 0.07
		local low = 7 + rough(x / 300, z / 300, 2) * 8
		return low + smooth(0.16, 0.21, n) * 74 + smooth(0.27, 0.31, n) * 66 + smooth(0.42, 0.45, n) * 48
	end,
	islands = function(x: number, z: number): number
		local n = rough(x / 1050, z / 1050, 4)
		return if n > 0.24 then (n - 0.24) * 330 * (1 + crest(x / 420, z / 420) * 0.8) - 3 else (n - 0.24) * 60 - 6
	end,
} :: { [string]: (number, number) -> number }
-- Which two lands meet here and how far one has turned into the other.
function M.meet(legs: { Leg }, x: number, distance: number): (number, number, number)
	local here = M.leg(legs, x / distance * 100)
	local wide = 520
	for _, side in { 1, -1 } do
		local other = M.leg(legs, (x + side * wide) / distance * 100)
		if other ~= here then
			-- Halfway through at the border itself.
			local border = math.max(legs[here].from, legs[other].from) / 100 * distance
			local t = 0.5 * (1 - smooth(0, wide, math.abs(x - border)))
			return here, other, t
		end
	end
	return here, here, 0
end
function M.sea(legs: { Leg }, index: number, distance: number): string?
	for _, x in { index * M.long, (index + 0.5) * M.long, (index + 1) * M.long } do
		local a, b = M.meet(legs, x, distance)
		for _, i in { a, b } do
			if legs[i].relief == "islands" then
				return legs[i].ground
			end
		end
	end
	return nil
end
local function free(strips: { Strip }, x: number): (number, number, number, number)
	-- Level ground around every place to come down on, and a valley on the way.
	local wide, slope, dry, bare = 70, 420, 0, 0
	for _, s in strips do
		local far = math.max(s.at - x, x - s.at - s.length, 0)
		local need = (s.width / 2 + (if s.kind == "reef" then 24 else 90)) * (1 - smooth(300, 1500, far))
		if s.kind == "reef" then
			-- A back of rock in open sea: no meadow, no hills beside it.
			bare = math.max(bare, 1 - smooth(500, 1500, far))
		end
		if need > wide then
			wide = need
		end
		if far < 1500 then
			slope = math.max(slope, 420 + 380 * (1 - far / 1500))
			if s.kind ~= "river" then
				-- Wheels need dry land, also in the middle of a sea.
				dry = math.max(dry, 1 - smooth(200, 700, far))
			end
		end
	end
	return wide, slope, dry, bare
end
-- What the floors of the start cover, as level ground. A room is { x, side, reach }.
function M.place(rooms: { { number } }): Strip?
	local from: number = 1e9
	local to: number = -1e9
	local wide: number = 0
	for _, r in rooms do
		from = math.min(from, r[1] - r[3])
		to = math.max(to, r[1] + r[3])
		wide = math.max(wide, math.abs(r[2]) + r[3])
	end
	if to < from then
		return nil
	end
	return { name = "Place", kind = "place", at = from, length = to - from, width = wide * 2 } :: Strip
end
-- Where an area of the map lies that belongs to a strip: beside the middle of it, on
-- the side of the door, close enough to walk over. `reach` is half of its size.
export type Stand = { name: string, kind: string, at: number, length: number, width: number, middle: number, side: number, reach: number, model: any }
function M.stand(s: any, reach: number): Stand
	local middle = s.berth or s.at + s.length * 0.5
	local side = (if s.hand and s.hand > 0 then 1 else -1) * (math.min(s.width / 2, 70) + reach)
	return { name = s.area, kind = if s.kind == "reef" then "reef" else "place", at = middle - reach, length = reach * 2, width = (math.abs(side) + reach) * 2, middle = middle, side = side, reach = reach, model = nil }
end
function M.around(strips: { Strip }, place: Strip?, stands: { [string]: Stand }?): { Strip }
	local all = table.clone(strips)
	for _, one in stands or {} do
		table.insert(all, one :: any)
	end
	if place then
		table.insert(all, place)
	end
	return all
end
-- How much of an island there is: 1 on the ground around a strip, 0 out at sea. The
-- coast runs in bays.
function M.shore(dry: number, wide: number, x: number, side: number, bare: number?): number
	if bare and bare > 0 then
		-- Steep and jagged, the sea washes over its edges.
		local edge = wide + rough(x / 90 + 5, side / 90, 3) * 34
		return dry * (1 - smooth(edge, edge + 46, math.abs(side)))
	end
	local coast = wide + math.max(60, 260 + rough(x / 330 + 9, side / 330, 3) * 420)
	return dry * (1 - smooth(coast, coast + 300, math.abs(side)))
end
function M.high(legs: { Leg }, strips: { Strip }, distance: number, x: number, side: number): number
	local a, b, t = M.meet(legs, x, distance)
	local function of(i: number): number
		local shape = M.reliefs[legs[i].relief or "flat"] or M.reliefs.flat
		return if legs[i].relief == "islands" then shape(x, side) else math.max(0.5, shape(x, side))
	end
	local h = of(a)
	if b ~= a then
		h += (of(b) - h) * t
	end
	local wide, slope, dry, bare = free(strips, x)
	if bare > 0 then
		h += (-9 - h) * bare
	end
	local k = smooth(wide, wide + slope, math.abs(side))
	-- In the valley only a little of the shape is left, on a strip nothing.
	local rest = if math.abs(side) < wide then 0 else 0.08
	if h < 0 then
		h = math.max(h, -14)
		h += (0 - h) * M.shore(dry, wide, x, side, bare)
	end
	local level = math.min(h, 0)
	return level + (h - level) * math.max(k, rest * smooth(wide - 60, wide + 40, math.abs(side)))
end
local snow, beach = { 0.95, 0.97, 1 }, { 0.91, 0.84, 0.64 }
local function tint(leg: Leg, x: number, side: number, h: number, steep: number, land: number, bare: number): Hue
	local ground = M.hue(leg.ground)
	local kind = leg.relief or "flat"
	local n = rough(x / 260, side / 260, 3)
	local color = mix(ground, if n > 0 then { 1, 0.97, 0.86 } else { 0.1, 0.12, 0.08 }, math.abs(n) * 0.26)
	if kind == "mesas" or kind == "dunes" then
		if kind == "mesas" then
			-- Layers of old rock, visible in every wall.
			local band = math.sin(h * 0.34 + rough(x / 400, side / 400, 2) * 3)
			local rock = mix({ 0.66, 0.31, 0.18 }, { 0.86, 0.55, 0.33 }, band * 0.5 + 0.5)
			color = mix(color, rock, smooth(0.35, 0.9, steep) * 0.95)
			color = mix(color, { 0.76, 0.45, 0.27 }, smooth(40, 80, h) * 0.55 * (1 - smooth(0.35, 0.9, steep)))
		else
			color = mix(color, { 0.62, 0.42, 0.24 }, smooth(0.25, 0.7, steep) * 0.5)
		end
		return color
	elseif bare > 0.5 and h > -7 then
		-- Wet stone, foam where the sea breaks on it.
		local stone = mix({ 0.27, 0.28, 0.29 }, { 0.42, 0.42, 0.4 }, smooth(-0.3, 0.4, rough(x / 60, side / 60, 3)))
		return mix({ 0.86, 0.92, 0.92 }, stone, smooth(0.45, 0.8, land + n * 0.12))
	elseif kind == "islands" then
		if land > 0.72 and h < 5 then
			-- Sand all around, grass where wheels touch down.
			return mix(beach, mix({ 0.42, 0.58, 0.29 }, { 0.3, 0.47, 0.24 }, smooth(-0.2, 0.3, n)), smooth(0.86, 0.97, land + n * 0.06))
		end
		if h < 1 then
			return mix({ 0.42, 0.75, 0.72 }, ground, smooth(0, -10, h))
		end
		color = mix({ 0.42, 0.58, 0.29 }, { 0.25, 0.42, 0.22 }, smooth(-0.2, 0.3, n))
		color = mix(color, { 0.52, 0.5, 0.47 }, smooth(0.7, 1.3, steep))
		return mix(beach, color, smooth(5, 13, h + n * 4))
	end
	-- Woods in patches, darker than the meadows around them.
	local wood = rough(x / 430 + 40, side / 430, 4)
	color = mix(color, mix(ground, { 0.07, 0.2, 0.1 }, 0.62), smooth(0.06, 0.16, wood) * (1 - smooth(150, 260, h)))
	if kind == "mountains" or kind == "hills" then
		local rock = mix({ 0.42, 0.41, 0.42 }, { 0.6, 0.57, 0.54 }, rough(x / 90, side / 90, 2) + 0.5)
		color = mix(color, rock, math.max(smooth(0.55, 1, steep), smooth(120, 230, h + n * 60)))
		color = mix(color, snow, smooth(205, 285, h + n * 90 - steep * 34))
	end
	return color
end
-- Lines along the way and across it, close where one looks from near.
local function across(from: number, to: number, wide: number): { number }
	local out = {}
	local near = 44
	local v = from
	while v < to - 1 do
		table.insert(out, v)
		v += if math.abs(v + near / 2) < 1000 then near else wide
	end
	table.insert(out, to)
	return out
end
-- Triangles between the points of a grid, seen from above. `keep` leaves some out.
local function weave(faces: { number }, rows: number, cols: number, first: number, under: boolean, keep: ((number, number) -> boolean)?)
	for r = 1, rows - 1 do
		for c = 1, cols - 1 do
			if keep and not keep(r, c) then
				continue
			end
			local a = first + (r - 1) * cols + c
			local b, d, e = a + 1, a + cols, a + cols + 1
			for _, f in if under then { a, d, b, b, d, e } else { a, b, d, b, e, d } do
				table.insert(faces, f)
			end
		end
	end
end
local function three(list: { number }, a: number, b: number, c: number)
	table.insert(list, a)
	table.insert(list, b)
	table.insert(list, c)
end
-- One piece of land between two sides. Points start at the beginning of the piece,
-- forward is -Z. `rest` lets a device breathe in between.
function M.land(o: { legs: { Leg }, strips: { Strip }, distance: number, index: number, from: number, to: number, rest: (() -> ())? }): Sheet
	local start = o.index * M.long
	local rows, deep = 21, M.long / 20
	local cols = across(o.from, o.to, 200)
	local out: Sheet = { at = {}, normal = {}, color = {}, faces = {} }
	local function high(x: number, side: number): number
		return M.high(o.legs, o.strips, o.distance, x, side)
	end
	for r = 1, rows do
		local x = start + (r - 1) * deep
		local a, b, t = M.meet(o.legs, x, o.distance)
		local wide, _, dry, bare = free(o.strips, x)
		for _, side in cols do
			local shore = if dry > 0 then M.shore(dry, wide, x, side, bare) else 0
			local h = high(x, side)
			local dx = (high(x + 9, side) - high(x - 9, side)) / 18
			local dz = (high(x, side + 9) - high(x, side - 9)) / 18
			local steep = math.sqrt(dx * dx + dz * dz)
			local long = math.sqrt(steep * steep + 1)
			three(out.at, side, h, start - x)
			three(out.normal, -dz / long, 1 / long, dx / long)
			local color = tint(o.legs[a], x, side, h, steep, shore, bare)
			if b ~= a then
				-- The border runs in tongues, not along a ruler.
				local soft = math.clamp(t + rough(x / 200, side / 200, 2) * 0.5 * t * 2, 0, 1)
				color = mix(color, tint(o.legs[b], x, side, h, steep, shore, bare), soft)
			end
			three(out.color, color[1], color[2], color[3])
		end
		if o.rest then
			o.rest()
		end
	end
	weave(out.faces, rows, #cols, 0, false)
	return out
end

-- Clouds --------------------------------------------------------------------------
-- How thick the layer of clouds is here, below 0 there is a hole.
local function thick(x: number, side: number, cover: number): number
	return rough(x / 1300 + 7, side / 1300, 3) * 0.75 + (cover - 0.72) * 2.6
end
-- The top of the layer: many round heads next to each other.
function M.heads(x: number, side: number): number
	local wide = 170
	local cx, cz = math.floor(x / wide), math.floor(side / wide)
	local top = 0
	for i = -1, 1 do
		for j = -1, 1 do
			local a, b = cx + i, cz + j
			local roll = M.dice((a * 379 + b * 947) % 99991 + 3)
			roll()
			local px, pz = (a + roll()) * wide, (b + roll()) * wide
			local big = 95 + roll() * 85
			local d = (x - px) ^ 2 + (side - pz) ^ 2
			if d < big * big then
				top = math.max(top, math.sqrt(big * big - d) * (0.42 + 0.3 * roll()))
			end
		end
	end
	return top + rough(x / 70, side / 70, 2) * 12
end
-- How clouds look in fair weather and how in a storm: folds, heads, below. They
-- carry it in their points, a colour laid over them would leave the heads white.
local tones = {
	fair = { { 0.72, 0.79, 0.89 }, { 1, 1, 1 }, { 0.74, 0.78, 0.86 } },
	storm = { { 0.15, 0.17, 0.24 }, { 0.42, 0.45, 0.55 }, { 0.17, 0.19, 0.26 } },
}
-- One piece of the layer, seen from above and from below. Height 0 is its middle.
function M.layer(o: { legs: { Leg }, distance: number, index: number, from: number, to: number, rest: (() -> ())? }): Sheet
	local start = o.index * M.long
	local rows, deep = 23, M.long / 22
	local cols = across(o.from, o.to, 100)
	local out: Sheet = { at = {}, normal = {}, color = {}, faces = {} }
	local function cover(x: number): number
		local a, b, t = M.meet(o.legs, x, o.distance)
		local ca, cb = o.legs[a].cover or 0, o.legs[b].cover or 0
		return ca + (cb - ca) * t
	end
	-- Heavier the nearer the storm is.
	local function tone(x: number, part: number): any
		local a, b, t = M.meet(o.legs, x, o.distance)
		local wet = (if o.legs[a].storm then 1 - t else 0) + (if o.legs[b].storm then t else 0)
		return mix(tones.fair[part], tones.storm[part], wet)
	end
	local function top(x: number, side: number, c: number): number
		return M.heads(x, side) * smooth(0, 0.3, thick(x, side, c)) - 10
	end
	local here: { boolean } = {}
	for r = 1, rows do
		local x = start + (r - 1) * deep
		local c = cover(x)
		local fold, head = tone(x, 1), tone(x, 2)
		for _, side in cols do
			local h = top(x, side, c)
			local dx = (top(x + 8, side, c) - top(x - 8, side, c)) / 16
			local dz = (top(x, side + 8, c) - top(x, side - 8, c)) / 16
			local long = math.sqrt(dx * dx + dz * dz + 1)
			table.insert(here, c > 0.02 and thick(x, side, c) > 0)
			three(out.at, side, h, start - x)
			three(out.normal, -dz / long, 1 / long, dx / long)
			-- Deep folds are blue, heads are white.
			local color = mix(fold, head, smooth(-8, 62, h))
			three(out.color, color[1], color[2], color[3])
		end
		if o.rest then
			o.rest()
		end
	end
	local n = rows * #cols
	for i = 1, n do
		-- Below it hangs a little and is grey.
		local x, z = out.at[i * 3 - 2], out.at[i * 3]
		local hang = -14 - 14 * smooth(0, 0.4, rough((start - z) / 240, x / 240, 2) + 0.2)
		three(out.at, x, if here[i] then hang else -10, z)
		three(out.normal, 0, -1, 0)
		local under = tone(start - z, 3)
		three(out.color, under[1], under[2], under[3])
	end
	local function keep(r: number, c: number): boolean
		local a = (r - 1) * #cols + c
		return here[a] or here[a + 1] or here[a + #cols] or here[a + #cols + 1]
	end
	weave(out.faces, rows, #cols, 0, false, keep)
	weave(out.faces, rows, #cols, n, true, keep)
	return out
end
-- A single cloud: round heads piled up on a flat bottom. About two studs wide.
function M.puff(seed: number, storm: boolean?): Sheet
	local look = if storm then tones.storm else tones.fair
	local roll = M.dice(seed * 211 + 9)
	local heads: { { number } } = { { 0, 0.1, 0, 0.62 } }
	-- Many small heads on a wide body, piled up in the middle.
	for i = 1, 22 do
		local turn = i * 2.4 + roll()
		local far = 0.2 + 0.62 * roll()
		table.insert(heads, { math.cos(turn) * far * 1.25, (roll() - 0.2) * 0.52 * (1.1 - far), math.sin(turn) * far * 0.8, 0.14 + 0.2 * roll() * (1.25 - far) })
	end
	local rings, steps = 20, 36
	local out: Sheet = { at = {}, normal = {}, color = {}, faces = {} }
	local sum: { number } = {}
	for r = 0, rings do
		local up = math.pi * r / rings
		for s = 0, steps - 1 do
			local turn = 2 * math.pi * s / steps
			local dx, dy, dz = math.sin(up) * math.cos(turn), math.cos(up), math.sin(up) * math.sin(turn)
			local far = 0.3
			for _, h in heads do
				local along = dx * h[1] + dy * h[2] + dz * h[3]
				local off = h[1] ^ 2 + h[2] ^ 2 + h[3] ^ 2 - along ^ 2
				if off < h[4] ^ 2 then
					far = math.max(far, along + math.sqrt(h[4] ^ 2 - off))
				end
			end
			far *= 1 + math.noise(dx * 4 + seed, dy * 4, dz * 4) * 0.12 + math.noise(dx * 9, dy * 9 + seed, dz * 9) * 0.07
			local y = dy * far
			local flat = -0.2 + math.noise(dx * 2, dz * 2, seed) * 0.06
			three(out.at, dx * far, if y < flat then flat + (y - flat) * 0.12 else y, dz * far)
			three(sum, 0, 0, 0)
		end
	end
	local function point(i: number): (number, number, number)
		return out.at[i * 3 - 2], out.at[i * 3 - 1], out.at[i * 3]
	end
	local function face(a: number, b: number, c: number)
		local ax, ay, az = point(a)
		local bx, by, bz = point(b)
		local cx, cy, cz = point(c)
		local ux, uy, uz, vx, vy, vz = bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az
		local nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
		if nx * nx + ny * ny + nz * nz < 1e-12 then
			return
		end
		three(out.faces, a, b, c)
		for _, i in { a, b, c } do
			sum[i * 3 - 2] += nx
			sum[i * 3 - 1] += ny
			sum[i * 3] += nz
		end
	end
	for r = 0, rings - 1 do
		for s = 0, steps - 1 do
			local a, b = r * steps + s + 1, r * steps + (s + 1) % steps + 1
			face(a, b, a + steps)
			face(b, b + steps, a + steps)
		end
	end
	for i = 1, #out.at / 3 do
		local x, y, z = sum[i * 3 - 2], sum[i * 3 - 1], sum[i * 3]
		local long = math.sqrt(x * x + y * y + z * z)
		if long < 1e-9 then
			x, y, z, long = 0, if out.at[i * 3 - 1] > 0 then 1 else -1, 0, 1
		end
		three(out.normal, x / long, y / long, z / long)
		local color = mix(look[1], look[2], smooth(-0.25, 0.4, out.at[i * 3 - 1] + y / long * 0.12))
		three(out.color, color[1], color[2], color[3])
	end
	return out
end
-- Studs above the ground as one sees them. Close to the ground they are true, higher
-- up the land falls away faster, so that a climb feels like one.
function M.tall(y: number): number
	return if y < 60 then y else y + (y - 60) ^ 2 / 150
end
-- How much faster than true the land falls away at this height.
function M.slope(y: number): number
	return if y < 60 then 1 else 1 + (y - 60) / 75
end
-- 1 in the middle of the cloud layer, 0 well above or below.
function M.inside(tall: number, layer: number, cover: number): number
	if layer <= 0 or cover <= 0.05 then
		return 0
	end
	local gap = tall - layer
	return (1 - smooth(30, 95, math.abs(gap - 14))) * math.clamp(cover * 1.6, 0, 1)
end
-- The part of a strip that lies on one piece, nil without any.
function M.part(s: Strip, index: number): (number?, number?)
	local a, b = math.max(s.at, index * M.long), math.min(s.at + s.length, (index + 1) * M.long)
	if b - a < 1 then
		return nil, nil
	end
	return a, b
end
return M
