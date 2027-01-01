--!strict
local M = require("./shared")
return function(t: any)
	t.test("typed answers are read kindly", function()
		local q = { kind = "say", right = { "Elephant" } }
		t.expect({ M.right(q, " elephant!"), M.right(q, "elefant"), M.right(q, "elephnt"), M.right(q, "ant") }).toEqual({ true, false, true, false })
		t.expect(M.right({ kind = "choose", right = { "1000000" } }, "1000001")).toBe(false)
	end)
	t.test("quick answers give more", function()
		t.expect({ M.points(100, 0, 10), M.points(100, 5, 10), M.points(100, 99, 10) }).toEqual({ 100, 75, 50 })
	end)
	t.test("sums are right and their wrong answers wrong", function()
		for level = 1, 8 do
			for _ = 1, 40 do
				local q = M.sum(level, math.random)
				t.expect(table.find(q.wrong, q.right[1])).toBe(nil)
				local a, sign, b = string.match(q.ask, "(%d+) (%S) (%d+)")
				local x, y = tonumber(a) :: number, tonumber(b) :: number
				t.expect(tostring(if sign == "+" then x + y elseif sign == "-" then x - y else x * y)).toBe(q.right[1])
			end
		end
	end)
end
