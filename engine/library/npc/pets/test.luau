return function()
	local M = require("./shared") :: any
	local cfg = { per = 0.1, tierFactor = 2, first = 10, growth = 2, levels = 4 }
	local one = M.total(cfg, { { level = 1, tier = 1, stats = { coins = 1.5, taken = 0.5, luck = 1 } } })
	assert(one.coins == 1.5 and one.taken == 0.5 and one.luck == nil)
	local strong = M.total(cfg, { { level = 6, tier = 2, stats = { coins = 1.5, taken = 0.5 } } })
	assert(strong.coins == 2.5 and strong.taken == 0.25, "Stronger pets help more")
	local level, rest = M.grow(cfg, 1, 0, 35)
	assert(level == 3 and rest == 5, "Ten and twenty for two levels")
	level, rest = M.grow(cfg, 3, 0, 1000)
	assert(level == 4 and rest == 0, "It ends at the highest level")
	local odds = M.odds({ { pet = "a", weight = 90 }, { pet = "b", weight = 10 } }, 1)
	assert(odds[2].share == 0.1 and M.percent(odds[2].share) == "10 %")
	local lucky = M.odds({ { pet = "a", weight = 90 }, { pet = "b", weight = 10 } }, 9)
	assert(lucky[1].share == 0.5 and lucky[2].share == 0.5, "Luck counts for what is rare")
	assert(M.percent(0.0002) == "0.020 %")
	local a, b, c, d = M.place(1, 4, 4), M.place(2, 4, 4), M.place(3, 4, 4), M.place(4, 4, 4)
	assert(a.X == -4 and b.X == 0 and c.X == 4 and a.Z == 4 and d.X == 0 and d.Z == 8)
	local list = { p1 = { kind = "cat", tier = 1, level = 5 }, p2 = { kind = "cat", tier = 1, level = 1 }, p3 = { kind = "cat", tier = 2, level = 1 }, p4 = { kind = "cat", tier = 1, level = 3 }, p5 = { kind = "cat", tier = 1, level = 2 } }
	local same = M.same(list, "p1", 3)
	assert(#same == 3 and same[1] == "p1" and same[2] == "p2" and same[3] == "p5", "The weakest are used")
	assert(M.same(list, "p3", 3) == nil and M.same(list, "p9", 1) == nil)
end
