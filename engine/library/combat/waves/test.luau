--!strict
local M = require("./shared")
return function(t: any)
	local waves = { { groups = { { kind = "a", count = 4, gap = 1 } } }, { groups = { { kind = "a", count = 10, gap = 1 }, { kind = "b", count = 1, gap = 0 } } } }
	t.test("the plan holds, more players meet more", function()
		local groups, strong = M.plan(waves, 1, 1, 0.5, 1.2)
		t.expect(groups[1].count).toBe(4)
		t.expect(strong).toBe(1)
		t.expect(M.plan(waves, 1, 3, 0.5, 1.2)[1].count).toBe(8)
	end)
	t.test("after the last wave it grows", function()
		local groups, strong = M.plan(waves, 4, 1, 0.5, 1.2)
		t.expect(groups[1].count).toBe(13)
		t.expect(groups[2].count).toBe(1)
		t.expect(strong).toBeCloseTo(1.44)
	end)
end
