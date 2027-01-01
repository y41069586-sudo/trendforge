--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("water makes it quicker, also while nobody is there", function()
		local cell = { at = 100, grown = 5, wet = 110 }
		assert(M.grown(cell, 105, 0.5) == 10, "Wet it grows at full speed")
		assert(M.grown(cell, 130, 0.5) == 25, "Ten wet and twenty at half speed")
		assert(M.grown({ at = 100, grown = 0 }, 90, 1) == 0, "A clock that goes back takes nothing away")
	end)
	t.test("the time that is left is what it takes", function()
		local cell = { at = 100, grown = 0, wet = 110 }
		local left = M.left(cell, 100, 0.5, 30)
		assert(left == 50 and math.abs(M.grown(cell, 100 + left, 0.5) - 30) < 1e-9, "Ten wet and forty dry")
		assert(M.left(cell, 100, 0.5, 4) == 4 and M.left(cell, 500, 0.5, 30) == 0, "Wrong numbers")
		assert(M.left(cell, 120, 0, 30) == math.huge, "Without water it never does")
	end)
	t.test("only the last look is ripe", function()
		assert(M.stage(0, 10, 3) == 1 and M.stage(5, 10, 3) == 2 and M.stage(9.9, 10, 3) == 2 and M.stage(10, 10, 3) == 3 and M.stage(0, 10, 1) == 1, "Wrong stage")
	end)
	t.test("places and rare ones", function()
		local a, b = M.place(1, 3, 2, 6), M.place(6, 3, 2, 6)
		assert(a.X == -6 and a.Z == -3 and b.X == 6 and b.Z == 3, "Wrong places")
		local list = { { key = "a", chance = 0.1 }, { key = "b", chance = 0.2 } }
		assert(M.variant(list, 1, 0.05).key == "a" and M.variant(list, 1, 0.25).key == "b" and M.variant(list, 1, 0.31) == nil and M.variant(list, 2, 0.31).key == "b", "Wrong draw")
	end)
end
