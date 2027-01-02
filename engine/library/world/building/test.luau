--!strict
local M = require("./shared")

-- Two rooms of 6 by 4 squares beside each other, a door in rows 2 and 3 (from 0),
-- a tall shelf in the first one and a low table in the second.
local function text(open: number): string
	return table.concat({
		"12,4,-12,-4",
		"aaaaaabbbbbb/aaaaaabbbbbb/aaaaaabbbbbb/aaaaaabbbbbb",
		"............/...#...oo.../...#......../............",
		"Hall,z,6,2,3," .. open,
	}, "|")
end
return function(t: any)
	t.test("walls stop, open doors let through", function()
		local shut, open = M.read(text(0)), M.read(text(1))
		t.expect(M.way(shut, -11, 1, 11, 1)).toBeNil()
		local way = M.way(open, -11, 1, 11, 1) :: any
		t.expect(way ~= nil).toBe(true)
		t.expect(way[#way].x).toBe(11)
		open.by.Hall.open = false
		t.expect(M.way(open, -11, 1, 11, 1)).toBeNil()
	end)
	t.test("nobody walks through furniture", function()
		local p = M.read(text(1))
		local way = M.way(p, -11, -1, 11, -1) :: any
		local x, z = -11, -1
		for _, v in way do
			t.expect(M.clear(p, x, z, v.x, v.z) or math.abs(v.x - x) + math.abs(v.z - z) <= 2.01).toBe(true)
			x, z = v.x, v.z
		end
		t.expect(M.long(-11, -1, way) >= 22).toBe(true)
	end)
	t.test("tall things and shut doors hide somebody, low ones do not", function()
		local p = M.read(text(1))
		t.expect(M.sees(p, -11, -1, -3, -1)).toBe(false)
		t.expect(M.sees(p, 1, -1, 11, -1)).toBe(true)
		t.expect(M.sees(p, -1, 1, 3, 1)).toBe(true)
		t.expect(M.sees(p, -1, -3, 3, -3)).toBe(false)
		p.by.Hall.open = false
		t.expect(M.sees(p, -1, 1, 3, 1)).toBe(false)
	end)
	t.test("whoever stands in furniture starts from the next free place", function()
		local p = M.read(text(1))
		local c, r = M.free(p, 3, -1)
		t.expect(p.floor[r][c]).toBe(".")
		t.expect(p.rooms[r][c]).toBe("b")
	end)
	t.test("nobody walks below a wheel unless they have to", function()
		local rows = "aaaaaaa/aaaaaaa/aaaaaaa/aaaaaaa/aaaaaaa"
		local function plan(floor: string): any
			return M.read("7,5,0,0|" .. rows .. "|" .. floor .. "|")
		end
		local around = plan("......./..ouo../..ouo../..ouo../.......")
		local way = M.way(around, 7, 1, 7, 9) :: any
		for _, v in way do
			t.expect(around.under[(math.floor(v.z / 2) + 1) * 1000 + math.floor(v.x / 2) + 1]).toBeNil()
		end
		t.expect(#way > 1).toBe(true)
		-- Walled up on both sides the way below is the only one, and somebody who
		-- stands there is reached.
		local only = plan("......./ooouooo/ooouooo/ooouooo/.......")
		t.expect(M.way(only, 7, 1, 7, 9) ~= nil).toBe(true)
		t.expect(M.way(around, 1, 5, 7, 5) ~= nil).toBe(true)
	end)
end
