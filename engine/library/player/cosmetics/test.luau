--!strict
local M = require("./shared")
return function(t: any)
	local plain = { key = "a", pass = "", level = 0, stat = "", goal = 0, price = 10, found = false }
	local function with(more: any): any
		local c: any = table.clone(plain)
		for k, v in more do
			c[k] = v
		end
		return c
	end
	local state = { own = { z = true }, passes = {}, level = 3, stats = { Wins = 4 }, coins = 10 }
	t.test("each condition is told by its name", function()
		t.expect(M.why(plain, state)).toBeNil()
		t.expect(M.why(with({ key = "z" }), state)).toBe("owned")
		t.expect(M.why(with({ level = 5 }), state)).toBe("level")
		t.expect(M.why(with({ stat = "Wins", goal = 5 }), state)).toBe("goal")
		t.expect(M.why(with({ stat = "Wins", goal = 4, price = 0 }), state)).toBeNil()
		t.expect(M.why(with({ pass = "vip" }), state)).toBe("pass")
		t.expect(M.why(with({ found = true }), state)).toBe("found")
		t.expect(M.why(with({ price = 11 }), state)).toBe("price")
	end)
end
