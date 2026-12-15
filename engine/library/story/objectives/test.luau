--!strict
local M = require("./shared")

return function(t: any)
	t.test("cannot skip, overcount or repeat completion", function()
		local s = M.new({ { key = "a", count = 2 }, { key = "b" } })
		for _, k in { "b", "a", "a", "a", "b", "b" } do
			s.record(k)
		end
		t.expect(s.index).toBe(3)
		t.expect(s.done).toBe(0)
	end)
end
