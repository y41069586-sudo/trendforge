--!strict
local M = require("./shared")

return function(t: any)
	t.test("cone, occlusion and light", function()
		t.expect(M.sees(15, 1, true, true, 12)).toBe(true)
		t.expect(M.sees(15, 1, true, false, 12)).toBe(false)
		t.expect(M.sees(10, -1, true, true, 12)).toBe(false)
		t.expect(M.sees(10, 1, false, true, 12)).toBe(false)
	end)
	t.test("warning before pursuit, no omniscient tracking", function()
		local s, c = {}, { notice = 2, memory = 4 }
		t.expect(M.step(s, 1, "a", nil, 0, c)).toBe("warning")
		t.expect(M.step(s, 1, "b", nil, 2, c)).toBe("chase")
		t.expect(M.step(s, nil, nil, nil, 3, c)).toBe("search")
		t.expect(s.last).toBe("b")
		t.expect(M.step(s, nil, nil, nil, 6, c)).toBe("patrol")
		t.expect(M.step(s, nil, nil, "c", 7, c)).toBe("search")
	end)
end
