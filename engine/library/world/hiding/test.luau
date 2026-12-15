--!strict
local M = require("./shared")

return function(t: any)
	t.test("one occupant per spot, cleanup on disconnect", function()
		local s = {}
		t.expect(M.enter(s, 1, "bed")).toBe(true)
		t.expect(M.enter(s, 2, "bed")).toBe(false)
		t.expect(M.enter(s, 1, "closet")).toBe(false)
		t.expect(M.leave(s, 1)).toBe("bed")
		t.expect(M.enter(s, 2, "bed")).toBe(true)
	end)
end
