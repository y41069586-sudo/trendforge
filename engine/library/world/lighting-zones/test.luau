--!strict
local M = require("./shared")

return function(t: any)
	t.test("power dominates flicker and day wraps", function()
		t.expect(M.hour({ daySeconds = 0 }, 10)).toBeNil()
		t.expect(M.hour({ daySeconds = 60, startHour = 20 }, 15)).toBe(2)
		t.expect(M.enabled(false, 5, 7)).toBe(false)
		t.expect(M.enabled(true, 5, 5)).toBe(true)
	end)
	t.test("lit only inside a lamp that is on", function()
		t.expect(M.lit({ { enabled = true, distance = 5, radius = 10 } })).toBe(true)
		t.expect(M.lit({ { enabled = true, distance = 9.5, radius = 10 } })).toBe(false)
		t.expect(M.lit({ { enabled = false, distance = 0, radius = 10 } })).toBe(false)
		t.expect(M.lit({})).toBe(false)
	end)
end
