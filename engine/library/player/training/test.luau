--!strict
local M = require("./shared")
return function(t: any)
	t.test("stations open in order", function()
		t.expect(M.offer(2, 1)).toBe("train")
		t.expect(M.offer(2, 2)).toBe("train")
		t.expect(M.offer(2, 3)).toBe("buy")
		t.expect(M.offer(2, 4)).toBe("locked")
	end)
	t.test("repetitions to a goal", function()
		t.expect(M.reps(20, 50, 4)).toBe(8)
		t.expect(M.reps(60, 50, 4)).toBe(0)
	end)
end
