--!strict
local M = require("./shared")

return function(t: any)
	t.test("gate unavailable choices and reject expired replies", function()
		local s = { flags = {}, expires = 10, at = "a", nodes = { a = { choices = { { requires = "x" }, {
			flag = "x",
			next = "a",
		} } } } }
		t.expect(M.choose(s, 2, 0)).toBe(false)
		t.expect(M.choose(s, 1, 12)).toBe(false)
		M.choose(s, 1, 1)
		t.expect(#M.options(s.nodes.a, s.flags)).toBe(2)
	end)
end
