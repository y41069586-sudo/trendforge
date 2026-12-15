--!strict
local M = require("./shared")

return function(t: any)
	t.test("one purchase per upgrade", function()
		local d = {}
		t.expect(M.upgrade(d, "x")).toBe(true)
		t.expect(M.upgrade(d, "x")).toBe(false)
	end)
end
