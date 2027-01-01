--!strict
local M = require("./shared")
return function(t: any)
	t.test("a long rope hangs, a tight one does not", function()
		local low = M.hang(Vector3.zero, Vector3.new(10, 0, 0), 14, 10)[6]
		t.expect(low.Y < -3).toBe(true)
		t.expect(M.hang(Vector3.zero, Vector3.new(10, 0, 0), 10, 10)[6].Y).toBe(0)
	end)
	t.test("a rope only holds outward", function()
		t.expect(M.hold(Vector3.new(0, -5, 0), Vector3.new(0, -9, 0), Vector3.zero, 10)).toEqual(Vector3.new(0, -9, 0))
		local v = M.hold(Vector3.new(0, -11, 0), Vector3.new(6, -9, 0), Vector3.zero, 10)
		t.expect(v.X == 6 and v.Y > 0).toBe(true)
	end)
	t.test("the nearest point of a line", function()
		local s, at = M.along(Vector3.zero, Vector3.new(10, 0, 0), Vector3.new(4, 7, 0))
		t.expect(s).toBeCloseTo(0.4)
		t.expect(at.X).toBeCloseTo(4)
	end)
end
