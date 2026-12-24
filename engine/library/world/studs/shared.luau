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
M.reliefs = { keys = { wide = 32, cells = 12, size = 576 }, caps = { wide = 32, cells = 10, size = 480 }, night = { wide = 32, cells = 12, size = 576 } }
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
