--!strict
local M = require("./shared")

return function(t: any)
	t.test("no duplicate reservation or double release", function()
		local s = M.new(1)
		t.expect(s.add(1, "a")).toBe(true)
		t.expect(s.add(2, "a")).toBe(false)
		t.expect(s.remove(1)).toBe("a")
		t.expect(s.remove(1)).toBeNil()
		t.expect(s.full()).toBe(false)
	end)
end
