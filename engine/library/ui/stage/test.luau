--!strict
local M = require("./shared")

return function(t: any)
	local function move(extra: { [string]: any }): any
		local m = { who = "a", what = "x", from = 0, to = 10, at = 0, till = 1, each = 0, way = "steady", again = 0 }
		for k, v in extra do
			(m :: any)[k] = v
		end
		return m
	end
	t.test("a move follows what is loaded, one piece after the other", function()
		t.expect(M.value(move({}), 0.5, 0, 1, 1)).toBe(5)
		t.expect(M.value(move({ at = 0.5 }), 0.4, 0, 1, 1)).toBe(0)
		local m = move({ each = 0.5 })
		t.expect(M.value(m, 0.5, 0, 1, 3)).toBe(10)
		t.expect(M.value(m, 0.5, 0, 3, 3)).toBe(0)
		t.expect(M.value(m, 1, 0, 3, 3)).toBe(10)
	end)
	t.test("what sways comes back to where it began", function()
		local m = move({ again = 2 })
		t.expect(M.value(m, 0, 0, 1, 1)).toBe(0)
		t.expect(M.value(m, 0, 1, 1, 1)).toBe(10)
		t.expect(M.value(m, 1, 2, 1, 1)).toBe(0)
	end)
	t.test("every way ends exactly where it should", function()
		for _, way in { "steady", "soft", "snap", "drop" } do
			t.expect(math.abs(M.ease(way, 0)) < 1e-6 and math.abs(M.ease(way, 1) - 1) < 1e-6).toBe(true)
		end
	end)
	t.test("the board turns its letters until the words stand there", function()
		t.expect(M.flap("GATE 7", 1, 3)).toBe("GATE 7")
		t.expect(M.flap("GATE 7", 0, 3) ~= "GATE 7").toBe(true)
		t.expect(#M.flap("GATE 7", 0.4, 3)).toBe(6)
		t.expect(M.flap("GATE 7", 0.5, 3):sub(1, 3)).toBe("GAT")
	end)
	t.test("the stage fits on every screen and words are filled in", function()
		local w, h = M.fit(667, 375)
		t.expect(w <= 667 and h <= 375.5 and math.abs(w / h - 16 / 9) < 0.01).toBe(true)
		t.expect(M.words("{title}: {share} % {none}", { title = "A", share = "4" })).toBe("A: 4 % ")
		local x, y = M.spot(4, 3, 0.1, 0.2, 0.3, 0.4, 0)
		t.expect(x).toBe(0.1)
		t.expect(math.abs(y - 0.6) < 1e-9).toBe(true)
	end)
end
