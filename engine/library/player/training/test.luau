--!strict
local M = require("./shared")
return function(t: any)
	t.test("stations open in order", function()
		t.expect(M.offer(2, 1)).toBe("train")
		t.expect(M.offer(2, 2)).toBe("train")
		t.expect(M.offer(2, 3)).toBe("buy")
		t.expect(M.offer(2, 4)).toBe("locked")
	end)
	t.test("levels fill one after the other and get longer", function()
		local function level(points: number): string
			return table.concat({ M.level(points, 12, 1.22) }, " ")
		end
		t.expect(level(0)).toBe("1 0 12")
		t.expect(level(11)).toBe("1 11 12")
		t.expect(level(12)).toBe("2 0 15")
		t.expect(level(30)).toBe("3 3 18")
		t.expect(level(-5)).toBe("1 0 12")
	end)
	t.test("repetitions to a goal", function()
		t.expect(M.reps(20, 50, 4)).toBe(8)
		t.expect(M.reps(60, 50, 4)).toBe(0)
	end)
end
