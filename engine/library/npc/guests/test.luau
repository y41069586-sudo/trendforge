--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("quick service pays more", function()
		assert(M.pay(20, 1, 0.5, 1) == 30 and M.pay(20, 2, 0.5, 0) == 40 and M.pay(0, 1, 1, 1) == 1, "Wrong pay")
	end)
	t.test("stars follow what happens", function()
		local good, bad = 3, 3
		for _ = 1, 60 do
			good, bad = M.rating(good, 1), M.rating(bad, 0)
		end
		assert(good > 4.9 and good <= 5 and bad < 0.1 and bad >= 0, "From nothing to five")
		assert(M.every(10, 5) == 5 and M.every(10, 0) == 15, "A good name brings more")
	end)
	t.test("nobody wants the same twice", function()
		local things = { { key = "a", weight = 1 }, { key = "b", weight = 1 }, { key = "c", weight = 0 } }
		local list = M.wishes(things, "", 3, function()
			return 0.99
		end)
		assert(#list == 2 or #list == 3, "Several wishes")
		for i, one in list do
			for k = i + 1, #list do
				assert(list[k].key ~= one.key, "The same twice")
			end
		end
		assert(M.wishes(things, "b", 3, function()
			return 0.1
		end)[1].key == "b", "It wants what it likes")
	end)
end
