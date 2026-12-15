--!strict
local M = require("./shared")

return function(t: any)
	t.test("exhaustion and empty battery", function()
		local s = M.new(5)
		M.action(s, "Light", 0, true, 2)
		M.action(s, "Sprint", 0, true, 2)
		M.tick(s, 9, true)
		t.expect(s.light or s.sprint).toBe(false)
		t.expect(M.action(s, "Light", 10, true, 2)).toBe(false)
	end)
	t.test("one boost until landing and dash cooldown", function()
		local s = M.new(10)
		for _, k in { "Jump", "Dash" } do
			t.expect(M.action(s, k, 1, false, 3)).toBe(true)
			t.expect(M.action(s, k, 2, false, 3)).toBe(false)
		end
		M.tick(s, 1, true)
		t.expect(M.action(s, "Jump", 4, false, 3)).toBe(true)
	end)
end
