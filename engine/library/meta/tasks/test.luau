--!strict
local M = require("./shared")
local kit = require("../../core/kit/shared")
return function(t: any)
	t.test("a week starts on Monday", function()
		-- 2027-01-03 is a Sunday, 2027-01-04 a Monday.
		local _, a = M.when(1798934400)
		local _, b = M.when(1799020800)
		t.expect(b - a).toBe(1)
	end)
	t.test("the same day draws the same, another day others, never one twice", function()
		local pool = {}
		for i = 1, 12 do
			table.insert(pool, { key = "t" .. i, span = "day" })
		end
		local a, b = M.draw(pool, "day", 3, 100, kit.hash), M.draw(pool, "day", 3, 100, kit.hash)
		t.expect(a).toEqual(b)
		t.expect(a[1].key ~= a[2].key and a[2].key ~= a[3].key and a[1].key ~= a[3].key).toBe(true)
		local other = false
		for day = 101, 110 do
			other = other or M.draw(pool, "day", 3, day, kit.hash)[1].key ~= a[1].key
		end
		t.expect(other).toBe(true)
		t.expect(#M.draw(pool, "week", 3, 1, kit.hash)).toBe(0)
	end)
end
