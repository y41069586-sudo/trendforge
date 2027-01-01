--!strict
local M = require("./shared") :: any
return function(t: any)
	local seed = 11
	local function roll(): number
		seed = (seed * 16807) % 2147483647
		return seed / 2147483647
	end
	local carp, rare = { key = "carp", weight = 90, small = 1, big = 5, power = 1 }, { key = "rare", weight = 10, small = 10, big = 20, power = 3 }
	t.test("luck brings rare ones, and never makes them sure", function()
		local a, b = M.chance({ carp, rare }, 1), M.chance({ carp, rare }, 3)
		assert(math.abs(a[2].share - 0.1) < 1e-9 and b[2].share > 0.2 and b[2].share < 0.4, "Wrong shares")
		assert(M.draw(a, 0.5) == carp and M.draw(a, 0.95) == rare and M.draw({}, 0.5) == nil, "Wrong draw")
	end)
	t.test("heavy ones are rarer and worth more", function()
		local n = 0
		for _ = 1, 500 do
			local k = M.kilos(carp, roll())
			assert(k >= 1 and k <= 5, "Outside of its size")
			n += if k > 3 then 1 else 0
		end
		assert(n > 60 and n < 200, `{n} of 500 are heavy`)
		assert(M.worth(carp, 3) == 1 and M.worth(carp, 5) > 1.5, "Wrong worth")
	end)
	local function play(fish: any, rod: number, how: (any) -> boolean): string
		local f = M.fight(fish, rod, 7)
		for _ = 1, 3000 do
			local ends = M.step(f, how(f), 0.1, roll)
			if ends then
				return ends
			end
		end
		return "never"
	end
	t.test("whoever watches wins, whoever only holds or sleeps does not", function()
		for _ = 1, 30 do
			assert(play(carp, 1, function(f)
				return not f.tears
			end) == "landed", "A good hand loses a carp")
			assert(play(rare, 1, function(f)
				return not f.tears
			end) == "landed", "A good hand loses a strong one")
			assert(play(carp, 1, function()
				return false
			end) == "away", "It catches itself")
			assert(play(rare, 1, function()
				return true
			end) == "snap", "Holding is enough")
		end
		assert(play(carp, 20, function()
			return true
		end) ~= "never", "A fight without an end")
	end)
end
