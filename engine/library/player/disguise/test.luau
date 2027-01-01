--!strict
local M = require("./shared")
return function(t: any)
	t.test("rest, level, price", function()
		local kind = { key = "a", level = 2, price = 5 }
		t.expect(M.may(kind, {}, 9, 1)).toBe("rest")
		t.expect(M.may(kind, {}, 1, 0)).toBe("level")
		t.expect(M.may(kind, {}, 2, 0)).toBe("price")
		t.expect(M.may(kind, { a = true }, 2, 0)).toBeNil()
	end)
end
