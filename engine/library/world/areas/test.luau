--!strict
local M = require("./shared")

return function(t: any)
	local cfg = { bag = 8, bagStep = 6, bagPrice = 40, unlockPrice = 180 }
	t.test("a bag never overflows or loses goods", function()
		local load, taken = M.take(6, 5, M.capacity(0, cfg))
		t.expect(load).toBe(8)
		t.expect(taken).toBe(2)
		t.expect((select(2, M.take(8, 1, 8)))).toBe(0)
	end)
	t.test("prices rise", function()
		t.expect(M.bagPrice(1, cfg) > M.bagPrice(0, cfg)).toBe(true)
		t.expect(M.unlockPrice(2, cfg)).toBe(540)
	end)
	t.test("a building shows its first stage at once and its last at the top level", function()
		t.expect(M.stage(1, 6, 5)).toBe(1)
		t.expect(M.stage(6, 6, 5)).toBe(5)
		for level = 2, 6 do
			t.expect(M.stage(level, 6, 5) >= M.stage(level - 1, 6, 5)).toBe(true)
		end
	end)
	t.test("the next step follows the state of the player", function()
		local s: any = {
			collect = true,
			sell = "Market",
			shop = "Tools",
			unlock = "Deep field",
			resource = "crystals",
			load = 2,
			capacity = 8,
			coins = 0,
			bagPrice = 40,
			unlockPrice = 180,
		}
		t.expect((M.goal(s))).toBe("Collect crystals (2/8)")
		s.load = 8
		t.expect((M.goal(s))).toBe("Sell your crystals")
		s.load, s.coins = 0, 50
		t.expect((M.goal(s))).toBe("Buy a bigger bag")
		s.coins = 200
		t.expect((M.goal(s))).toBe("Open Deep field")
	end)
	t.test("somebody who can work on their own plot is sent there", function()
		local s: any = {
			collect = true,
			shop = "Tools",
			resource = "crystals",
			load = 0,
			capacity = 8,
			coins = 60,
			bagPrice = 40,
			unlock = "Deep field",
			unlockPrice = 180,
			plot = { title = "Claim a free plot", hint = "Use the green pad", ready = true },
		}
		local text, _, kind = M.goal(s)
		t.expect(text).toBe("Claim a free plot")
		t.expect(kind).toBe("plot")
		-- Nothing to do there yet: collect for it, the hint says what for.
		s.plot = { title = "Earn 100 coins", hint = "Next up: the press", ready = false, price = 100 }
		local _, hint, way = M.goal(s)
		t.expect(way).toBe("collect")
		t.expect(hint).toBe("Next up: the press, 100 coins")
		-- A bag that costs a third pays back.
		s.plot.price = 200
		t.expect((M.goal(s))).toBe("Buy a bigger bag")
	end)
end
