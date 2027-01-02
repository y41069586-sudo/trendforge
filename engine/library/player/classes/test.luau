--!strict
local M = require("./shared")
return function(t: any)
	t.test("level first, then the price", function()
		local class = { key = "a", level = 5, price = 100 }
		t.expect(M.open(class, {}, 1)).toBe("level")
		t.expect(M.open(class, {}, 5)).toBe("price")
		t.expect(M.open(class, { a = true }, 5)).toBeNil()
	end)
	t.test("some are rare in a server", function()
		t.expect(M.room({ most = 2 }, 1)).toBe(true)
		t.expect(M.room({ most = 2 }, 2)).toBe(false)
		t.expect(M.room({ most = 0 }, 99)).toBe(true)
	end)
end
