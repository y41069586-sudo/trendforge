--!strict
local M = require("./shared")
return function(t: any)
	t.test("the highest reached name counts", function()
		local names = { { at = 3, text = "a" }, { at = 10, text = "c" }, { at = 5, text = "b" } }
		t.expect(M.name(names, 2)).toBeNil()
		t.expect(M.name(names, 7).text).toBe("b")
		t.expect(M.name(names, 99).text).toBe("c")
	end)
	t.test("a bounty grows and has an end", function()
		t.expect(M.bounty(2, 10, 50)).toBe(0)
		t.expect(M.bounty(4, 10, 50)).toBe(20)
		t.expect(M.bounty(40, 10, 50)).toBe(50)
	end)
end
