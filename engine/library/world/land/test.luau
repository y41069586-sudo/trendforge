--!strict
local M = require("./shared")
local letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-"
-- The same writing as src/terrain.ts.
local function write(heights: { number }): string
	local out = {}
	for _, h in heights do
		local v = math.floor((h + 64) * 8 + 0.5)
		local a = v // 72
		table.insert(out, letters:sub(a + 1, a + 1) .. string.char(48 + v % 72))
	end
	return table.concat(out)
end
-- Three by three points, 8 studs apart: a slope that rises from the sea.
local text = write({ -26, 0, 20, -26, 0, 20, -26, 0, 20.5 })
local function land()
	return M.read(0, 0, 8, 3, 3, text, "CABCABCAB")
end
return function(t: any)
	t.test("written heights come back and lie even between the points", function()
		local f = land()
		t.expect(M.height(f, 0, 0)).toBe(-26)
		t.expect(M.height(f, 8, 4)).toBe(0)
		t.expect(M.height(f, 12, 0)).toBe(10)
		t.expect(M.height(f, 16, 16)).toBe(20.5)
		-- Outside the last edge goes on.
		t.expect(M.height(f, 500, 0)).toBe(20)
		t.expect(M.stuffAt(f, 1, 1)).toBe(2)
	end)
	t.test("a text that does not fit its grid is refused", function()
		t.expect(function()
			M.read(0, 0, 8, 4, 3, text, "CABCABCAB")
		end).toThrow("grid")
	end)
	t.test("voxels are full below the ground, part full at it and wet above the bed", function()
		local b: any = M.block(land(), 0, 0, 24, -4)
		t.expect(b.nx == 4 and b.nz == 4).toBe(true)
		local function at(i: number, y: number)
			local j = (y - b.y) // 4 + 1
			return b.solid[i][j][1], b.liquid[i][j][1]
		end
		-- First column: ground at -19.5.
		local solid, liquid = at(1, -20)
		t.expect(solid).toBeCloseTo(0.125, 0.001)
		t.expect(liquid).toBe(1)
		solid, liquid = at(1, -4)
		t.expect(solid == 0 and liquid == 0).toBe(true)
		solid, liquid = at(1, -24)
		t.expect(solid == 1 and liquid == 0).toBe(true)
		-- Last column stands high and dry.
		solid, liquid = at(4, 4)
		t.expect(solid == 1 and liquid == 0).toBe(true)
	end)
	t.test("beyond the land there is nothing to grow", function()
		t.expect(M.block(land(), 16, 0, 24, -4)).toBeNil()
	end)
	t.test("materials bring their colour", function()
		local list = M.materials("Grass:5f9f4a,Rock:7a7f86")
		t.expect(#list).toBe(2)
		t.expect(list[2].name).toBe("Rock")
		t.expect(list[1].g).toBe(159)
	end)
end
