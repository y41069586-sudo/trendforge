--!strict
local M = require("./shared")
return function(t: any)
	t.test("a stud is bright on one side, dark on the other and clear around", function()
		local size = 64
		local tile = M.tile(size, 0.3)
		t.expect(buffer.len(tile)).toBe(size * size * 4)
		local function at(x: number, y: number): (number, number)
			local i = (y * size + x) * 4
			return buffer.readu8(tile, i), buffer.readu8(tile, i + 3)
		end
		local light, lit = at(17, 17)
		local dark, shaded = at(46, 46)
		t.expect(light).toBe(255)
		t.expect(dark).toBe(0)
		t.expect(lit > 40 and shaded > 40).toBe(true)
		local _, corner = at(0, 0)
		t.expect(corner).toBe(0)
	end)
	t.test("a relief of keys has gaps, letters, light and coloured keys", function()
		local gap = { M.key(M.look(0, 0), 0.01, 0.5) }
		t.expect(gap[1] < 60 and gap[4] > 0.5).toBe(true)
		local face = { M.key(M.look(0, 0), 0.2, 0.2) }
		t.expect(face[1]).toBe(255)
		local tints, letters, ink = 0, {}, 0
		for c = 0, 7 do
			for r = 0, 7 do
				local look = M.look(c, r)
				tints += if look.tint then 1 else 0
				letters[look.letter] = true
				for i = 0, 9 do
					local red, _, _, cover = M.key(look, 0.3 + i * 0.04, 0.5)
					ink += if red == 43 and cover > 0.8 then 1 else 0
				end
			end
		end
		t.expect(tints >= 3 and tints <= 12).toBe(true)
		local n = 0
		for _ in letters do
			n += 1
		end
		t.expect(n >= 10).toBe(true)
		t.expect(ink > 60).toBe(true)
		t.expect(M.look(3, 5).letter).toBe(M.look(27, 29).letter)
	end)
	t.test("only faces with room carry studs, the bottom never", function()
		t.expect(#M.faces("Block", 10, 10, 10, 2)).toBe(5)
		t.expect(table.concat(M.faces("Block", 40, 0.2, 40, 2), " ")).toBe("Top")
		t.expect(#M.faces("Block", 1, 9, 1, 2)).toBe(0)
		t.expect(#M.faces("Ball", 10, 10, 10, 2)).toBe(0)
		t.expect(table.concat(M.faces("Wedge", 8, 6, 8, 2), " ")).toBe("Top Front Back Left Right")
	end)
	t.test("floors and wallpapers repeat without a seam", function()
		for _, name in { "boards", "parquet", "tiles", "checker", "cobbles", "carpet", "damask", "stripes", "cement", "meadow", "earth" } do
			t.expect(M.drawn(name)).toBe(true)
			local size, tile = M.reliefs[name].size, M.relief(name)
			t.expect(buffer.len(tile)).toBe(size * size * 4)
			-- Light and shade of a pixel, shade is negative.
			local function at(x: number, y: number): number
				local o = (y * size + x) * 4
				return buffer.readu8(tile, o + 3) * (if buffer.readu8(tile, o) < 128 then -1 else 1)
			end
			local function step(from: number, to: number, across: boolean): number
				local sum = 0
				for i = 0, size - 1, 4 do
					sum += math.abs(if across then at(from, i) - at(to, i) else at(i, from) - at(i, to))
				end
				return sum
			end
			for _, across in { true, false } do
				local most = 0
				for n = 0, size - 2 do
					most = math.max(most, step(n, n + 1, across))
				end
				t.expect(step(size - 1, 0, across) <= most * 1.05).toBe(true)
				t.expect(most > 0).toBe(true)
			end
		end
		t.expect(M.drawn("keys")).toBe(false)
		-- Without pictures floors look for a material of Roblox, wallpapers stay.
		t.expect(M.plain("keys")).toBe("CeramicTiles")
		t.expect(M.plain("cobbles")).toBe("Cobblestone")
		t.expect(M.plain("damask")).toBe(nil)
	end)
end
