--!strict
local M = require("./shared")

return function(t: any)
	t.test("one occupant per spot, cleanup on disconnect", function()
		local s = {}
		t.expect(M.enter(s, 1, "bed")).toBe(true)
		t.expect(M.enter(s, 2, "bed")).toBe(false)
		t.expect(M.enter(s, 1, "closet")).toBe(false)
		t.expect(M.leave(s, 1)).toBe("bed")
		t.expect(M.enter(s, 2, "bed")).toBe(true)
	end)
	t.test("whoever holds their breath is not heard, whoever breathes is found", function()
		local calm, loud = M.lungs(), M.lungs()
		local word: string? = nil
		for _ = 1, 50 do
			assert(M.breathe(calm, 0.1, true, 5) == nil, "Nobody hears them")
			word = M.breathe(loud, 0.1, false, 5) or word
		end
		t.expect(word).toBe("heard")
		for _ = 1, 30 do
			word = M.breathe(loud, 0.1, false, 5) or word
		end
		t.expect(word).toBe("found")
	end)
	t.test("nobody holds it forever, and far away one breathes in peace", function()
		local l = M.lungs()
		local gasps = 0
		for _ = 1, 70 do
			gasps += if M.breathe(l, 0.1, true, 30) == "gasp" then 1 else 0
		end
		t.expect(gasps).toBe(1)
		for _ = 1, 300 do
			assert(M.breathe(l, 0.1, false, 30) == nil, "Far away nobody hears anything")
		end
		t.expect(l.air).toBe(1)
	end)
end
