--!strict
local M = require("./shared")

return function(t: any)
	t.test("edge and debounce", function()
		local z = { mode = "repeat" }
		t.expect(M.inside(-2, 1, 0, { X = 4, Y = 2, Z = 3 })).toBe(true)
		t.expect(M.step(z, 1, true)).toBe("enter")
		t.expect(M.step(z, 1, true)).toBeNil()
		t.expect(M.step(z, 1, false)).toBe("exit")
		t.expect(M.step(z, 1, true)).toBe("enter")
	end)
	t.test("global and individual limits", function()
		for _, mode in { "player", "once" } do
			local z = { mode = mode }
			M.step(z, 1, true)
			M.step(z, 1, false)
			t.expect(M.step(z, 1, true)).toBeNil()
			t.expect(M.step(z, 2, true)).toBe(if mode == "player" then "enter" else nil)
		end
	end)
end
