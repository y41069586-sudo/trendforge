--!strict
local M = require("./shared")

return function(t: any)
	t.test("a guard opens first, everything else is pressed at once", function()
		local done, open = M.press("guard", false)
		t.expect(done).toBe(false)
		t.expect(open).toBe(true)
		done = M.press("guard", open)
		t.expect(done).toBe(true)
		t.expect((M.press("key", false))).toBe(true)
	end)
	t.test("a knob stays on its steps and stops at both ends", function()
		t.expect(M.turn(143, 1, 10, 0, 200)).toBe(150)
		t.expect(M.turn(195, 1, 10, 0, 200)).toBe(200)
		t.expect(M.turn(0, -1, 10, 0, 200)).toBe(0)
	end)
	t.test("a key goes in and comes back", function()
		t.expect(M.dip(0)).toBe(0)
		t.expect(M.dip(0.1)).toBe(1)
		t.expect(M.dip(0.25) < 1 and M.dip(0.25) > 0).toBe(true)
		t.expect(M.dip(1)).toBe(0)
	end)
	t.test("a switch ends exactly on its side", function()
		local now = -1
		for _ = 1, 60 do
			now = M.snap(now, 1, 1 / 60)
		end
		t.expect(now).toBe(1)
	end)
end
