--!strict
local M = require("./shared")

return function(t: any)
	t.test("board does not expose account keys", function()
		t.expect(M.lines({ { key = "private", value = 10 } })).toBe("High scores\n#1   10")
	end)
end
