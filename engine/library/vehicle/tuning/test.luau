--!strict
local M = require("./shared") :: any
return function(t: any)
	local parts = { { key = "a", does = "speed", each = 0.1, levels = 5, price = 100, growth = 2 }, { key = "b", does = "speed", each = 0.5, levels = 1, price = 1, growth = 1 }, { key = "c", does = "tank", each = 1, levels = 3, price = 1, growth = 1 } }
	t.test("levels add up and end at their top", function()
		local f = M.factors(parts, { a = 9, b = 1 })
		assert(math.abs(f.speed - 2) < 1e-9 and f.tank == 1 and f.turn == 1, "Wrong factors")
		assert(M.price(parts[1], 0) == 100 and M.price(parts[1], 3) == 800, "Wrong price")
	end)
	t.test("an empty one crawls, a worn one is slower, a new one is not", function()
		assert(M.left(0.4, 1, 1) == 1 and M.left(0.4, 1, 0) == 0.6 and M.left(0.4, 0, 1) < 0.25 and M.left(0.4, 0, 1) > 0, "Wrong rest")
	end)
	t.test("fuel follows the way, the bill what is missing", function()
		assert(M.used(1, 50, 200) == 0.75 and M.used(0.1, 50, 200) == 0 and M.used(0.5, 50, 0) == 0.5, "Wrong use")
		assert(M.bill(20, 0.25) == 15 and M.bill(20, 1) == 0, "Wrong bill")
	end)
end
