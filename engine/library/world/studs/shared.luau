--!strict
-- Draws the small patterns blocks can carry and says which faces carry them.
-- Free of Roblox.
local M = {}
export type Face = { name: string, wide: number, tall: number }
-- One pixel of the tile: brightness (1 white, 0 black) and how much of it covers
-- the colour of the block. u and v run from -0.5 to 0.5, light comes from the top left.
function M.pixel(u: number, v: number, strength: number): (number, number)
	local r = math.sqrt(u * u + v * v)
	if math.abs(r - 0.315) < 0.04 then
		local side = (-u - v) / 0.45
		return if side > 0 then 1 else 0, math.min(1, math.abs(side)) * strength
	elseif r < 0.28 then
		return 1, strength * 0.2
	end
	return 0, 0
end
-- The whole tile as bytes: red, green, blue, alpha for each pixel.
function M.tile(size: number, strength: number): buffer
	local out = buffer.create(size * size * 4)
	for y = 0, size - 1 do
		for x = 0, size - 1 do
			local light, cover = M.pixel((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5, strength)
			local at = (y * size + x) * 4
			for k = 0, 2 do
				buffer.writeu8(out, at + k, math.round(light * 255))
			end
			buffer.writeu8(out, at + 3, math.round(cover * 255))
		end
	end
	return out
end
-- Faces with room for a stud. Nobody sees the bottom.
function M.faces(shape: string, x: number, y: number, z: number, width: number): { string }
	local out: { string } = {}
	local function add(name: string, wide: number, tall: number)
		if wide >= width * 0.95 and tall >= width * 0.95 then
			table.insert(out, name)
		end
	end
	if shape ~= "Block" and shape ~= "Wedge" then
		return out
	end
	if shape == "Block" then
		add("Top", x, z)
		add("Front", x, y)
	else
		-- The documentation does not say which side the slope counts as, so both get
		-- it. The other one has no surface and shows nothing.
		add("Top", x, math.sqrt(y * y + z * z))
		add("Front", x, math.sqrt(y * y + z * z))
	end
	add("Back", x, y)
	add("Left", z, y)
	add("Right", z, y)
	return out
end

-- Reliefs ----------------------------------------------------------------------
-- A wall of hundreds of small things as one block: a part with the attribute
-- Relief = "keys" looks like many small keys of a keyboard.
-- `wide` studs one drawn tile covers, `cells` keys along each side of it. "caps"
-- are larger ones to walk on, "night" are dark ones with letters of light.
M.reliefs = { keys = { wide = 32, cells = 12, size = 576 }, caps = { wide = 32, cells = 10, size = 480 }, night = { wide = 32, cells = 12, size = 576 } } :: { [string]: { wide: number, cells: number, size: number } }
-- What floors and walls of rooms are made of: a drawing of joints, grain and
-- figures in light and shade over the colour of the block, never a colour itself.
local function hash(x: number, y: number): number
	local n = math.sin(x * 127.1 + y * 311.7) * 43758.5453
	return n - math.floor(n)
end
-- Soft noise that repeats after `every` steps, so no seam shows between tiles.
local function noise(x: number, y: number, ex: number, ey: number): number
	local i, j = math.floor(x), math.floor(y)
	local u, v = x - i, y - j
	u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
	local a, b = hash(i % ex, j % ey), hash((i + 1) % ex, j % ey)
	local c, d = hash(i % ex, (j + 1) % ey), hash((i + 1) % ex, (j + 1) % ey)
	return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v
end
-- Every drawing answers for a place in studs: below zero darker, above lighter.
type Drawing = { wide: number, size: number, at: (x: number, y: number) -> number }
local function wood(x: number, y: number, own: number): number
	-- Grain along y, every board from another tree.
	local slow = noise(x * 3 + own * 31, y * 0.25, 48, 4)
	return (hash(own * 7.3, own * 3.1) - 0.5) * 0.3 + (noise(x * 12 + slow * 3, y * 0.5 + own * 5, 192, 8) - 0.5) * 0.2 - (if slow > 0.8 then 0.08 else 0)
end
local function joint(d: number, wide: number): number
	-- Dark in the gap, a thin light beside it where the edge is broken.
	return if d < wide then -0.62 elseif d < wide * 2.2 then 0.1 else 0
end
local function stone(x: number, y: number, own: number): number
	local bend = noise(x * 0.5, y * 0.5, 8, 8) * 3
	local vein = math.abs(noise(x * 0.75 + bend + own * 9, y * 0.75 + bend, 1e6, 1e6) - 0.5)
	return (hash(own * 5.1, own) - 0.5) * 0.12 + (noise(x * 2, y * 2, 32, 32) - 0.5) * 0.12 + (if vein < 0.018 then -0.2 elseif vein < 0.05 then -0.07 else 0)
end
local drawings: { [string]: Drawing } = {
	boards = { wide = 16, size = 512, at = function(x, y)
		local wide = 16 / 14
		local n = math.floor(x / wide)
		-- Boards end where their neighbours do not.
		local long = (y + hash(n, 3) * 16) % 16
		local cut = 6 + hash(n, 9) * 4
		local part = if long < cut then 0 else 1
		local across = x - n * wide
		local d = math.min(across, wide - across, math.abs(long - cut) + 0.012, long + 0.012, 16 - long + 0.012)
		local own = n * 2 + part
		local nail = math.min(math.abs(long - cut), long)
		return joint(d, 0.03) + wood(across, y, own) + (if nail > 0.16 and nail < 0.26 and math.abs(math.abs(across - wide / 2) - 0.36) < 0.045 then -0.4 else 0)
	end },
	parquet = { wide = 16, size = 512, at = function(x, y)
		-- Herringbone: staves of one by four, turned against each other.
		local i, j = math.floor(x), math.floor(y)
		local k = (i - j) % 8
		local flat = k < 4
		local along = if flat then k + x - i else (7 - k) + y - j
		local across = if flat then y - j else x - i
		local own = if flat then hash((i - k) % 16, j) * 40 else hash(i, (j - (7 - k)) % 16) * 40 + 50
		return joint(math.min(across, 1 - across, along, 4 - along), 0.026) + wood(across, along, own) * 0.9 + (if flat then 0.05 else -0.05)
	end },
	tiles = { wide = 15, size = 480, at = function(x, y)
		local i, j = math.floor(x / 2.5), math.floor(y / 2.5)
		local u, v = x - i * 2.5, y - j * 2.5
		return joint(math.min(u, 2.5 - u, v, 2.5 - v), 0.035) + stone(x, y, hash(i, j) * 20)
	end },
	checker = { wide = 15, size = 480, at = function(x, y)
		local i, j = math.floor(x / 2.5), math.floor(y / 2.5)
		local u, v = x - i * 2.5, y - j * 2.5
		return joint(math.min(u, 2.5 - u, v, 2.5 - v), 0.03) + stone(x, y, hash(i, j) * 20) + (if (i + j) % 2 == 0 then -0.42 else 0.12)
	end },
	cobbles = { wide = 12, size = 512, at = function(x, y)
		-- Setts in rows, rounded at their corners, none like the next one.
		local j = math.floor(y)
		local along = x + (j % 2) * 0.75 + hash(j, 7) * 0.4
		local i = math.floor(along / 1.5)
		local own = hash(i % 8, j % 12)
		local u, v = along - i * 1.5 - 0.75, y - j - 0.5
		local reach = 0.06 + own * 0.03
		local round = 0.22
		local du, dv = math.abs(u) - (0.75 - reach - round), math.abs(v) - (0.5 - reach - round)
		local d = round - math.sqrt(math.max(du, 0) ^ 2 + math.max(dv, 0) ^ 2) - math.min(math.max(du, dv), 0)
		local grit = (noise(x * 4, y * 4, 48, 48) - 0.5) * 0.18
		if d < 0 then
			return -0.55 + grit
		end
		-- The light comes from one side, the crown of a stone is worn.
		local rim = math.max(0, 1 - d / 0.16)
		return (own - 0.5) * 0.34 + grit + rim * (if u + v < 0 then 0.12 else -0.2)
	end },
	carpet = { wide = 8, size = 512, at = function(x, y)
		-- Loops of wool, and a small figure in every second field.
		local loop = math.sin(x * math.pi * 8) * math.sin(y * math.pi * 8) * 0.09
		local u, v = (x % 2) - 1, (y % 2) - 1
		if (math.floor(x / 2) + math.floor(y / 2)) % 2 == 1 then
			u, v = u * 0.55, v * 0.55
		end
		local d = math.abs(u) + math.abs(v)
		local figure = if math.abs(d - 0.72) < 0.05 then 0.2 elseif d < 0.3 then 0.16 elseif math.abs(d - 0.45) < 0.03 then -0.16 else 0
		return loop + figure + (noise(x * 2, y * 2, 16, 16) - 0.5) * 0.1
	end },
	damask = { wide = 8, size = 512, at = function(x, y)
		-- An old wallpaper: a net of curved bands and a blossom in every field.
		local column = math.floor(x / 2)
		local u = (x % 2) - 1
		local v = ((y + column * 2) % 4) / 2 - 1
		local band = math.abs(math.abs(u) - (0.5 + 0.5 * math.cos(v * math.pi)) * 0.96)
		local r, a = math.sqrt(u * u * 1.7 + v * v), math.atan2(u * 1.3, -v)
		local petal = 0.42 + 0.16 * math.abs(math.cos(a * 2.5)) - 0.05 * math.cos(a * 10)
		local bud = 0.2 + 0.06 * math.cos(a * 6)
		local out = 0
		if band < 0.045 then
			out = 0.15
		elseif band < 0.09 and math.sin(v * 40) > 0 then
			out = 0.09
		end
		if r < bud then
			out = if r < bud * 0.55 then -0.06 else 0.17
		elseif r < petal then
			out = if r > petal - 0.05 then 0.19 else 0.1 + 0.05 * math.cos(a * 25)
		end
		return out + math.sin(y * math.pi * 16) * 0.012 + (noise(x, y * 0.5, 8, 2) - 0.5) * 0.1
	end },
	stripes = { wide = 8, size = 256, at = function(x, y)
		local u = x % 2
		local edge = math.min(math.abs(u - 1), u, 2 - u)
		return (if u < 1 then 0.07 else -0.05) + (if edge < 0.04 then 0.16 elseif edge > 0.12 and edge < 0.15 then 0.1 else 0) + (noise(x, y * 0.5, 8, 2) - 0.5) * 0.1
	end },
	cement = { wide = 24, size = 480, at = function(x, y)
		local u, v = x % 12, y % 12
		local crack = math.abs(noise(x * 0.35 + noise(x * 2, y * 2, 48, 48) * 0.4, y * 0.35, 1e6, 1e6) - 0.52)
		local spot = noise(x * 0.25, y * 0.25, 6, 6)
		return joint(math.min(u, 12 - u, v, 12 - v), 0.05) * 0.8 + (spot - 0.5) * 0.3 + (noise(x * 4, y * 4, 96, 96) - 0.5) * 0.14 + (if crack < 0.004 and spot > 0.45 then -0.3 else 0)
	end },
}
for name, how in drawings do
	M.reliefs[name] = { wide = how.wide, cells = 8, size = how.size }
end
-- Everything of a room keeps its own material where pictures are not allowed.
function M.drawn(name: string): boolean
	return drawings[name] ~= nil
end
-- Letters of five by seven dots, row by row from above.
local font: { [string]: { number } } = {
	A = { 14, 17, 17, 31, 17, 17, 17 },
	B = { 30, 17, 17, 30, 17, 17, 30 },
	C = { 14, 17, 16, 16, 16, 17, 14 },
	D = { 30, 17, 17, 17, 17, 17, 30 },
	E = { 31, 16, 16, 30, 16, 16, 31 },
	F = { 31, 16, 16, 30, 16, 16, 16 },
	G = { 14, 17, 16, 23, 17, 17, 14 },
	H = { 17, 17, 17, 31, 17, 17, 17 },
	K = { 17, 18, 20, 24, 20, 18, 17 },
	L = { 16, 16, 16, 16, 16, 16, 31 },
	M = { 17, 27, 21, 21, 17, 17, 17 },
	N = { 17, 25, 21, 19, 17, 17, 17 },
	O = { 14, 17, 17, 17, 17, 17, 14 },
	P = { 30, 17, 17, 30, 16, 16, 16 },
	R = { 30, 17, 17, 30, 20, 18, 17 },
	S = { 15, 16, 16, 14, 1, 1, 30 },
	T = { 31, 4, 4, 4, 4, 4, 4 },
	U = { 17, 17, 17, 17, 17, 17, 14 },
	W = { 17, 17, 17, 21, 21, 27, 17 },
	X = { 17, 17, 10, 4, 10, 17, 17 },
	Y = { 17, 17, 10, 4, 4, 4, 4 },
	Z = { 31, 1, 2, 4, 8, 16, 31 },
}
local order = "AFKSWEDRTGHYUNMLOPCBXZ"
-- Every key has its own shade, one of eleven a strong colour of its own.
local loud = { { 255, 111, 181 }, { 47, 211, 192 }, { 255, 210, 63 }, { 91, 184, 255 } }
export type Look = { cover: number, tint: { number }?, letter: string }
function M.look(column: number, row: number): Look
	local c, r = column % 24, row % 24
	local n = (c * 5 + r * 3 + (c * c + r) // 3) % 11
	local i = (c * 7 + r * 5) % #order + 1
	return { cover = ({ 0.62, 0.24, 0.78, 0.44, 0.86, 0.3, 0.7, 0, 0.5, 0.8, 0.36 })[n + 1], tint = if n == 7 then loud[(c + r) % #loud + 1] else nil, letter = order:sub(i, i) }
end
-- One pixel of a key, u and v from 0 to 1: red, green, blue and cover.
function M.key(look: Look, u: number, v: number, night: boolean?): (number, number, number, number)
	local side = math.max(math.abs(u - 0.5), math.abs(v - 0.5))
	if side > 0.468 then
		-- The gap between two keys.
		return 30, 22, 52, 0.62
	end
	-- The case below the face, darker towards the bottom.
	local rim = side > 0.385
	if rim then
		if night then
			return 90, 80, 150, if v < 0.5 and 0.5 - v >= math.abs(u - 0.5) then 0.7 else 0.35
		end
		local low = v > 0.5 and v - 0.5 >= math.abs(u - 0.5)
		local high = v < 0.5 and 0.5 - v >= math.abs(u - 0.5)
		if look.tint then
			local k = if low then 0.62 elseif high then 1 else 0.8
			return look.tint[1] * k, look.tint[2] * k, look.tint[3] * k, 0.95
		end
		return if high then 255 else 40, if high then 255 else 30, if high then 255 else 70, if low then 0.42 elseif high then 0.5 else 0.2
	end
	local x, y = math.floor((u - 0.3) / 0.08), math.floor((v - 0.24) / 0.075)
	local line = if x >= 0 and x < 5 and y >= 0 and y < 7 then font[look.letter][y + 1] else 0
	if night then
		if bit32.btest(line, bit32.lshift(1, 4 - x)) then
			local c = loud[look.letter:byte() % #loud + 1]
			return c[1], c[2], c[3], 1
		end
		return 24, 20, 48, 0.45 + look.cover * 0.5
	end
	if bit32.btest(line, bit32.lshift(1, 4 - x)) then
		return 43, 36, 64, 0.82
	end
	if look.tint then
		return look.tint[1], look.tint[2], look.tint[3], 0.95
	end
	return 255, 255, 255, look.cover
end
-- A tile of a relief as bytes. `rest` may wait between two rows.
function M.relief(name: string, rest: (() -> ())?): buffer
	local how = (M.reliefs :: any)[name]
	local size, cells = how.size, how.cells
	local out = buffer.create(size * size * 4)
	local drawing = drawings[name]
	if drawing then
		local stud = how.wide / size
		for y = 0, size - 1 do
			for x = 0, size - 1 do
				local k = drawing.at((x + 0.5) * stud, (y + 0.5) * stud)
				-- Light over a dark colour shows much more than shade does.
				k = if k > 0 then math.min(k * 0.6, 0.4) else math.max(k, -0.8)
				-- Shade is a warm black, light a warm white.
				buffer.writeu32(out, (y * size + x) * 4, bit32.bor(if k < 0 then 0x060a10 else 0xe6f4ff, bit32.lshift(math.round(math.abs(k) * 255), 24)))
			end
			if rest and y % 4 == 3 then
				rest()
			end
		end
		return out
	end
	local step = size / cells
	for y = 0, size - 1 do
		for x = 0, size - 1 do
			local c, r = math.floor(x / step), math.floor(y / step)
			local red, green, blue, cover = M.key(M.look(c, r), (x % step + 0.5) / step, (y % step + 0.5) / step, name == "night")
			local at = (y * size + x) * 4
			buffer.writeu8(out, at, math.round(red))
			buffer.writeu8(out, at + 1, math.round(green))
			buffer.writeu8(out, at + 2, math.round(blue))
			buffer.writeu8(out, at + 3, math.round(cover * 255))
		end
		if rest then
			rest()
		end
	end
	return out
end
return M
