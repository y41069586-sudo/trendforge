--!strict
local M = require("./shared")
return function(t: any)
	local kind = { damage = 10, range = 20, pace = 1, price = 100, upgrades = { { price = 50, damage = 2, range = 1, speed = 2 }, { price = 90, damage = 1, range = 1.5, speed = 1 } } }
	t.test("each level adds to the one before", function()
		t.expect(M.at(kind, 1).damage).toBe(10)
		t.expect(M.at(kind, 3)).toEqual({ damage = 20, range = 30, pace = 0.5 })
		t.expect(M.at(kind, 9)).toEqual(M.at(kind, 3))
	end)
	t.test("selling never pays more than was paid", function()
		t.expect(M.worth(kind, 1, 0.6)).toBe(60)
		t.expect(M.worth(kind, 3, 1)).toBe(240)
	end)
end
