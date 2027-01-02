--!strict
local M = require("./shared")
return function(t: any)
	local function kind(key: string, odds: number): any
		return { key = key, name = key, odds = odds, color = "ffffff", look = "none", coins = 1 }
	end
	local list = M.order({ kind("a", 2), kind("c", 100), kind("b", 10) })
	t.test("the rarest one is tried first, the most common one takes the rest", function()
		t.expect(list[1].key).toBe("c")
		t.expect(list[3].key).toBe("a")
		t.expect(M.draw(list, 1, function()
			return 0.999
		end).key).toBe("a")
		t.expect(M.draw(list, 1, function()
			return 0.005
		end).key).toBe("c")
	end)
	t.test("the odds that are shown are the odds of the draw", function()
		for _, luck in { 1, 4 } do
			local says = M.chances(list, luck)
			t.expect(math.abs(says.a + says.b + says.c - 1) < 1e-9).toBe(true)
			local seed, got, many = 7, { a = 0, b = 0, c = 0 } :: { [string]: number }, 60000
			local function dice(): number
				seed = seed * 16807 % 2147483647
				return seed / 2147483647
			end
			for _ = 1, many do
				local k = M.draw(list, luck, dice)
				got[k.key] += 1
			end
			for key, share in says do
				t.expect(math.abs(got[key] / many - share) < 0.008).toBe(true)
			end
		end
	end)
	t.test("a bad run ends", function()
		t.expect(M.until_(0, 10)).toBe(9)
		t.expect(M.until_(9, 10)).toBe(0)
		t.expect(M.until_(10, 10)).toBe(9)
		t.expect(M.until_(3, 0)).toBe(-1)
	end)
	t.test("odds read like odds", function()
		t.expect(M.odds(0.5)).toBe("1 in 2")
		t.expect(M.odds(1 / 2500)).toBe("1 in 2,500")
		t.expect(M.odds(0.4)).toBe("1 in 2.5")
	end)
end
