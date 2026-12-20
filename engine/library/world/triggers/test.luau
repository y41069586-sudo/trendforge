--!strict
local M = require("./shared")

return function(t: any)
	t.test("team station progress survives repeats and accepts any order", function()
		local advance =
			M.stations({ { id = "A", activity = "repair" }, { id = "B", activity = "rest" }, { id = "road" } })
		t.expect(advance("road")).toBe(false)
		t.expect(advance("B")).toBe(true)
		local ok, text, done = advance("B")
		t.expect(ok).toBe(false)
		t.expect(text).toBe("Restore the stations  1/2")
		t.expect(done).toBe(false)
		advance("A")
		local _, final, complete = advance(nil)
		t.expect(complete).toBe(true)
		t.expect(final).toBe("District online  2/2")
	end)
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
