--!strict
local M = require("./shared") :: any
return function(t: any)
	local function roll(i: number): number
		return if i == 1 then 0.25 else 1
	end
	t.test("they lie where the form says", function()
		assert(M.place("line", 1, 5, 10, 0, roll).Z == -10 and M.place("line", 5, 5, 10, 0, roll).Z == 10, "A line has two ends")
		assert(M.place("line", 1, 1, 10, 0, roll).Magnitude == 0, "One lies in the middle")
		local a = M.place("ring", 1, 4, 6, 0, roll)
		assert(math.abs(a.Magnitude - 6) < 1e-6, "A ring is round")
		assert(math.abs(M.place("arc", 3, 5, 10, 0, roll).Y - 6) < 1e-6 and M.place("arc", 1, 5, 10, 0, roll).Y == 0, "A bow is highest in the middle")
		assert(M.place("grid", 1, 9, 6, 0, roll).X == -6 and M.place("grid", 9, 9, 6, 0, roll).Z == 6, "A grid fills its square")
		assert(math.abs(M.place("scatter", 1, 9, 6, 0, roll).Magnitude - 6) < 1e-6, "Nothing lies outside")
		assert(math.abs(M.place("line", 5, 5, 10, 90, roll).X - 10) < 1e-4, "It can be turned")
	end)
	t.test("a streak grows and ends", function()
		assert(M.streak(3, 10, 11, 1.5) == 4 and M.streak(3, 10, 12, 1.5) == 1, "Only what follows quickly counts")
		assert(M.factor(1, 0.1, 5) == 1 and math.abs(M.factor(3, 0.1, 5) - 1.2) < 1e-9 and M.factor(99, 0.1, 5) == 1.5, "It ends somewhere")
	end)
end
