--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("a case wants a number of clues and named ones", function()
		local case = { need = 2, needs = "a b" }
		assert(M.lacks(case, {}) == 2 and M.lacks(case, { a = true }) == 1, "Wrong number")
		assert(M.lacks(case, { c = true, d = true }) == 2, "The named ones are missing")
		assert(M.lacks(case, { a = true, b = true }) == 0, "Enough")
	end)
	t.test("an answer may be typed carelessly", function()
		assert(M.same(" the Baker!", "The baker") and not M.same("the bake", "The baker"), "Wrong answer")
	end)
	t.test("it beeps faster the closer it is", function()
		assert(M.beep(50, 40) == nil and M.beep(1, 40) < M.beep(20, 40) and M.beep(20, 40) < M.beep(39, 40), "Wrong beeps")
	end)
	t.test("two clues do not lie at one place", function()
		for i = 0, 9 do
			local out = M.hide({ { "a", "b" }, { "a", "b" }, { "c" } }, function()
				return i / 10
			end)
			assert(out[1] ~= out[2] and out[3] == "c", "Two at one place")
		end
		assert(M.hide({ { "a" }, { "a" } }, math.random)[2] == "a", "Too few places")
	end)
end
