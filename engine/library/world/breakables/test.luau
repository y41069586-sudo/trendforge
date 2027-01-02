--!strict
local M = require("./shared")
return function(t: any)
	t.test("a weak tool does nothing to hard things", function()
		t.expect(M.blow(10, 1, 2, 1)).toBe(0)
		t.expect(M.blow(10, 2, 2, 1.5)).toBe(15)
	end)
	t.test("cracks grow", function()
		t.expect({ M.cracks(100, 100), M.cracks(80, 100), M.cracks(40, 100), M.cracks(5, 100) }).toEqual({ 0, 0, 2, 3 })
	end)
	t.test("things in a field keep a distance", function()
		local near = math.huge
		for i = 1, 20 do
			for k = i + 1, 20 do
				local ax, az = M.place(i, 20, 20)
				local bx, bz = M.place(k, 20, 20)
				near = math.min(near, math.sqrt((ax - bx) ^ 2 + (az - bz) ^ 2))
			end
		end
		t.expect(near > 4).toBe(true)
	end)
end
