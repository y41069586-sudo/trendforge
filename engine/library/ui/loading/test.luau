--!strict
local M = require("./shared")
return function(t: any)
	t.test("the line never runs back and is only full when it is done", function()
		local last = 0
		for i = 0, 200 do
			local v = M.share(i * 0.1, 4)
			t.expect(v >= last and v < 1).toBe(true)
			last = v
		end
		t.expect(M.share(3, 4, 0.35)).toBe(1)
		t.expect(M.share(3, 4, 0.1) > M.share(3, 4)).toBe(true)
	end)
	t.test("tips take turns", function()
		t.expect(M.pick({ "a", "b" }, 3)).toBe("a")
		t.expect(M.pick({}, 1)).toBeNil()
		t.expect(M.typed("Hello", 0.2, 10)).toBe(2)
		t.expect(M.typed("Hello", 9, 10)).toBe(5)
	end)
end
