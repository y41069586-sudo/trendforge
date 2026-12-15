--!strict
local M = require("./shared")

return function(t: any)
	t.test("no overdraft, overflow or fractional awards", function()
		local d, c = {}, { cap = 100, maxFactor = 4 }
		for _, n in { -1, 0.5, math.huge, 0 / 0 } do
			t.expect(M.change(d, "x", n, 1, c, false)).toBe(false)
		end
		t.expect(M.change(d, "x", 50, 2, c, false)).toBe(true)
		t.expect(M.change(d, "x", 1, 1, c, false)).toBe(false)
		t.expect(M.change(d, "x", 101, 1, c, true)).toBe(false)
		t.expect(d.wallet.x).toBe(100)
	end)
end
