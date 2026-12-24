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
	t.test("only faces with room carry studs, the bottom never", function()
		t.expect(#M.faces("Block", 10, 10, 10, 2)).toBe(5)
		t.expect(table.concat(M.faces("Block", 40, 0.2, 40, 2), " ")).toBe("Top")
		t.expect(#M.faces("Block", 1, 9, 1, 2)).toBe(0)
		t.expect(#M.faces("Ball", 10, 10, 10, 2)).toBe(0)
		t.expect(table.concat(M.faces("Wedge", 8, 6, 8, 2), " ")).toBe("Top Front Back Left Right")
	end)
end
