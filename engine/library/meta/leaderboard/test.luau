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
	t.test("the best stand first and nobody with nothing", function()
		local rows = { { key = "u:1", value = 3 }, { key = "u:2", value = 0 }, { key = "u:3", value = 9 }, { key = "u:4", value = 3 } }
		local best = M.order(rows, 3)
		t.expect(#best).toBe(3)
		t.expect(best[1].key).toBe("u:3")
		t.expect(best[2].key).toBe("u:1")
		t.expect(#M.order(rows, 1)).toBe(1)
	end)
	t.test("the heading and the numbers can be the game's own", function()
		t.expect(M.lines({ { key = "u:1", value = 1200 } }, { "Builder" }, "Most coins", function()
			return "1.2K"
		end)).toBe("Most coins\n#1   Builder   1.2K")
	end)
end
