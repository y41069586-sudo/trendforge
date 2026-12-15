--!strict
local M = require("./shared")

return function(t: any)
	t.test("slot and stack limits, unequip at zero", function()
		local d, c = { equipped = "a" }, { slots = 1, stack = 2 }
		t.expect(M.add(d, c, "a", 2)).toBe(true)
		t.expect(M.add(d, c, "b", 1)).toBe(false)
		t.expect(M.add(d, c, "a", 1)).toBe(false)
		M.take(d, "a")
		M.take(d, "a")
		t.expect(d.equipped).toBeNil()
		t.expect(M.take(d, "a")).toBe(false)
		t.expect(M.add(d, c, "b", 1)).toBe(true)
	end)
end
