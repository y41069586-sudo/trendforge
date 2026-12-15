--!strict
local M = require("./shared")

return function(t: any)
	t.test("no friendly, blocked, early or distant tags", function()
		t.expect(M.allowed("a", "b", 3, 1, true, 1, 1, 4)).toBe(true)
		t.expect(M.allowed("a", "a", 3, 1, true, 1, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 3, 1, false, 1, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 3, 1, true, 2, 1, 4)).toBe(false)
		t.expect(M.allowed("a", "b", 5, 1, true, 1, 1, 4)).toBe(false)
	end)
end
