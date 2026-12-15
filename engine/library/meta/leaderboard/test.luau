--!strict
local M = require("./shared")

return function(t: any)
	t.test("board does not expose account keys", function()
		t.expect(M.lines({ { key = "private", value = 10 } })).toBe("High scores\n#1   10")
	end)
	t.test("names come from the lookup, never from the key", function()
		t.expect(M.lines({ { key = "u:1", value = 10 } }, { "Builder" })).toBe("High scores\n#1   Builder   10")
		t.expect(M.userId("u:156")).toBe(156)
		t.expect(M.userId("private")).toBeNil()
	end)
end
