--!strict
local M = require("./shared")

return function(t: any)
	t.test("rarer means stronger and never weaker", function()
		local last = 0
		for _, odds in { 1, 14, 15, 199, 200, 4999, 5000, 999999, 1e6, 1e12 } do
			local g = M.grade(odds)
			t.expect(g >= last).toBe(true)
			last = g
		end
		t.expect(M.grade(2)).toBe(1)
		t.expect(last).toBe(5)
	end)
	t.test("a high tier is never shown small", function()
		t.expect(M.grade(3, 4)).toBe(3)
		t.expect(M.grade(3, 7)).toBe(5)
		t.expect(M.grade(1e7, 1)).toBe(5)
	end)
	t.test("every scene is larger than the one before", function()
		for i = 2, #M.scenes do
			for key, value in M.scenes[i] :: any do
				t.expect(value >= (M.scenes[i - 1] :: any)[key]).toBe(true)
			end
			t.expect(M.scenes[i].shake > M.scenes[i - 1].shake).toBe(true)
		end
	end)
	t.test("numbers have breaks and end exactly at the odds", function()
		t.expect(M.commas(7)).toBe("7")
		t.expect(M.commas(100)).toBe("100")
		t.expect(M.commas(246727)).toBe("246,727")
		t.expect(M.counted(246727, 1)).toBe(246727)
		t.expect(M.counted(246727, 0)).toBe(1)
		t.expect(M.counted(500, 0.5) < 500).toBe(true)
	end)
	t.test("thrown things come down and stay", function()
		local y, down = M.fall(20, 0, 60, 0.2)
		t.expect(y > 0 and not down).toBe(true)
		y, down = M.fall(20, 0, 60, 3)
		t.expect(y).toBe(0)
		t.expect(down).toBe(true)
	end)
end
