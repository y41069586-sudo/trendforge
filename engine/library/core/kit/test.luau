--!strict
local M = require("./shared")
return function(t: any)
	t.test("picks by weight and never what weighs nothing", function()
		local list = { { w = 1 }, { w = 0 }, { w = 3 } }
		local function w(one: any)
			return one.w
		end
		t.expect(select(2, M.pick(list, w, 0))).toBe(1)
		t.expect(select(2, M.pick(list, w, 0.26))).toBe(3)
		t.expect(select(2, M.pick(list, w, 1))).toBe(3)
		t.expect((M.pick({ { w = 0 } }, w, 0.5))).toBeNil()
	end)
	t.test("the hash spreads and repeats", function()
		local low, high = 0, 0
		for i = 1, 1000 do
			local h = M.hash(i, 7)
			t.expect(h).toBe(M.hash(i, 7))
			low += if h < 0.5 then 1 else 0
			high += if h >= 0.5 then 1 else 0
		end
		t.expect(math.abs(low - high) < 120).toBe(true)
	end)
	t.test("clocks and shuffled lists", function()
		t.expect(M.clock(75)).toBe("1:15")
		t.expect(M.clock(3725)).toBe("1:02:05")
		local out = M.shuffle({ 1, 2, 3, 4 }, function()
			return 0
		end)
		table.sort(out)
		t.expect(out).toEqual({ 1, 2, 3, 4 })
	end)
	t.test("the main colour is the one most of a thing has", function()
		t.expect(M.main({ { color = "a", size = 5 }, { color = "b", size = 4 }, { color = "b", size = 3 } })).toBe("b")
		t.expect(M.main({})).toBe(nil)
	end)
end
