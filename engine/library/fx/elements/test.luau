--!strict
local M = require("./shared")
return function(t: any)
	t.test("a bolt starts and ends where it should and stays near", function()
		local points = M.zigzag(Vector3.zero, Vector3.new(0, 0, -30), 6, 2, function()
			return 1
		end)
		t.expect(#points).toBe(7)
		t.expect(points[1]).toBe(Vector3.zero)
		t.expect(points[7]).toBe(Vector3.new(0, 0, -30))
		for _, p in points do
			t.expect(math.abs(p.X) <= 2).toBe(true)
		end
	end)
	t.test("every look is complete", function()
		for _, name in M.names() do
			local look = M.looks[name]
			t.expect(#look.main).toBe(7)
			t.expect(#look.second).toBe(7)
		end
	end)
end
