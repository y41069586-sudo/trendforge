--!strict
local M = require("./shared")
return function(t: any)
	t.test("wind carries up to its speed and nobody faster", function()
		local way = M.way(90)
		t.expect(way.X).toBeCloseTo(-1)
		local v = Vector3.zero
		for _ = 1, 100 do
			v = M.carry(v, way, 40, 0.02)
		end
		t.expect(v:Dot(way)).toBeCloseTo(40)
		t.expect(M.carry(way * 90, way, 40, 1)).toEqual(way * 90)
	end)
	t.test("a field has an end", function()
		t.expect(M.inside(CFrame.new(0, 0, 0), Vector3.new(4, 10, 4), Vector3.new(1, 5, 1))).toBe(true)
		t.expect(M.inside(CFrame.new(0, 0, 0), Vector3.new(4, 10, 4), Vector3.new(1, 11, 1))).toBe(false)
	end)
end
