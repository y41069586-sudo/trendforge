--!strict
local M = require("./shared")

return function(t: any)
	t.test("no duplicate benefit or invalid pass association", function()
		local owned = {}
		t.expect(M.grant(owned, "boost")).toBe(true)
		t.expect(M.grant(owned, "boost")).toBe(false)
		t.expect(function()
			M.index({ { key = "bad", id = 2 } }, {})
		end).toThrow("unknown")
	end)
end
