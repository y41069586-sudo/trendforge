--!strict
local M = require("./shared")

return function(t: any)
	t.test("buttons fill two columns, three on a phone", function()
		local x, y = M.place(4, 50, 8, 2)
		t.expect(x).toBe(-58)
		t.expect(y).toBe(58)
		t.expect(M.columns(375)).toBe(3)
		t.expect(M.columns(720)).toBe(2)
	end)
	t.test("many buttons open more columns and stay on a phone", function()
		local wide = { true, false, false, false, false, false, false }
		for _, top in { 78, 142 } do
			for _, spot in M.arrange(wide, 375, top, 74, 12) do
				t.expect(top + spot.y + 74 <= 375).toBe(true)
			end
		end
		-- Few of them stay where they were.
		t.expect(M.arrange({ false, false, false, false }, 720, 142, 50, 8)[4].x).toBe(-58)
	end)
	t.test("on a phone no button lies under the thumb that jumps", function()
		local high = 375 - 58
		for _, size in { 56, 74 } do
			for _, spot in M.arrange({ true, false, false }, high, 142, size, 12, high - 94) do
				t.expect(-spot.x >= M.jump or 142 + spot.y + size <= high - 94).toBe(true)
				t.expect(142 + spot.y + size <= high).toBe(true)
			end
		end
	end)
	t.test("a wide button never hangs over the last column", function()
		local spots = M.arrange({ false, true, false }, 720, 142, 74, 12)
		t.expect(spots[2].x).toBe(0)
		t.expect(spots[2].y).toBe(86)
		t.expect(spots[3].y).toBe(172)
	end)
end
