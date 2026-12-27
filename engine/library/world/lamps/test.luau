--!strict
local M = require("./shared")
return function(t: any)
	t.test("the nearest lamps shine, no matter in which order they stand", function()
		local on = M.pick({ { far = 90, on = true }, { far = 4, on = false }, { far = 30, on = false }, { far = -8, on = false } }, 2)
		t.expect(on[1]).toBe(false)
		t.expect(on[2]).toBe(true)
		t.expect(on[3]).toBe(false)
		t.expect(on[4]).toBe(true)
	end)
	t.test("two lamps at the same distance do not take turns", function()
		local on = M.pick({ { far = 20, on = false }, { far = 21, on = true } }, 1)
		t.expect(on[1]).toBe(false)
		t.expect(on[2]).toBe(true)
		-- Clearly nearer wins.
		on = M.pick({ { far = 5, on = false }, { far = 21, on = true } }, 1)
		t.expect(on[1]).toBe(true)
	end)
	t.test("a lamp fades and stops at its own brightness", function()
		local level, steps = 0, 0
		while level < 2 do
			level = M.fade(level, 2, 2, 0.1, 0.8)
			steps += 1
		end
		t.expect(level).toBe(2)
		t.expect(steps >= 8 and steps <= 9).toBe(true)
		t.expect(M.fade(0.1, 0, 2, 0.1, 0.8)).toBe(0)
	end)
end
