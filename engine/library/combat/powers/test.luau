--!strict
local M = require("./shared")
return function(t: any)
	local p = { key = "a", cooldown = 2, cost = 30, charge = 0 }
	t.test("a power waits, costs and the energy comes back", function()
		local s = M.new(50, 0)
		t.expect(M.use(s, p, 50, 5, 0)).toBeNil()
		t.expect(M.use(s, p, 50, 5, 1)).toBe("wait")
		t.expect(M.use(s, p, 50, 1, 2)).toBe("energy")
		t.expect(M.use(s, p, 50, 5, 4)).toBeNil()
	end)
	t.test("a strong one has to be earned first", function()
		local big = { key = "b", cooldown = 0, cost = 0, charge = 100 }
		local s = M.new(50, 0)
		t.expect(M.use(s, big, 50, 1, 0)).toBe("charge")
		s.charge.b = 100
		t.expect(M.use(s, big, 50, 1, 0)).toBeNil()
		t.expect(M.use(s, big, 50, 1, 0)).toBe("charge")
	end)
end
