--!strict
-- Draws one stud and says which faces carry it. Free of Roblox.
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
return M
