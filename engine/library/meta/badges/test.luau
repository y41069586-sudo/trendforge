--!strict
local M = require("./shared")
return function(t: any)
	local list: any = { { key = "a", stat = "Runs", count = 1 }, { key = "b", stat = "Runs", count = 10 } }
	t.test("a badge is due once its count is reached", function()
		local d: any = {}
		t.expect(#M.due(d, list, function()
			return 0
		end)).toBe(0)
		local due = M.due(d, list, function()
			return 3
		end)
		t.expect(#due).toBe(1)
		t.expect(due[1].key).toBe("a")
	end)
	t.test("nobody gets the same badge twice", function()
		local d: any = {}
		t.expect(M.award(d, "a")).toBe(true)
		t.expect(M.award(d, "a")).toBe(false)
		t.expect(#M.due(d, list, function()
			return 99
		end)).toBe(1)
	end)
end
