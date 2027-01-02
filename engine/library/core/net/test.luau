--!strict
local M = require("./shared")

return function(t: any)
	t.test("spectators can sync but cannot act", function()
		t.expect(M.allowed("spectating", "party")).toBe(true)
		t.expect(M.allowed("down", "drive")).toBe(false)
		t.expect(M.allowed("spectating", "unlock")).toBe(false)
		t.expect(M.allowed("alive", "drive")).toBe(true)
		t.expect(M.allowed(nil, "ability")).toBe(true)
	end)
	t.test("whoever is out of a round still shops and takes presents", function()
		t.expect(M.allowed("spectating", "buy", true)).toBe(true)
		t.expect(M.allowed("down", "claim", true)).toBe(true)
		t.expect(M.allowed("spectating", "drive", nil)).toBe(false)
	end)
	t.test("closed schemas reject missing and unbounded values", function()
		local s = { n = { kind = "integer", min = 1, max = 4 } }
		assert(M.valid(s, { n = 4 }), "network invariant")
		for _, v in { {}, false, { n = 0 }, { n = 1.5 }, { n = 5 }, { n = math.huge }, { n = 0 / 0 }, { n = 1, x = 1 } } do
			assert(not M.valid(s, v), "network invariant")
		end
	end)
	t.test("strings and flags", function()
		local s = { id = { kind = "string", max = 2 }, on = { kind = "boolean" } }
		assert(M.valid(s, { id = "ok", on = false }), "network invariant")
		assert(not M.valid(s, { id = "bad", on = true }), "network invariant")
		assert(not M.valid(s, { id = "ok", on = 1 }), "network invariant")
	end)
	t.test("per-player burst, refill and replay rejection", function()
		local a, b, cfg = {}, {}, { rate = 2, burst = 1 }
		assert(M.accept(a, cfg, 0, 1), "network invariant")
		assert(not M.accept(a, cfg, 0.2, 2), "network invariant")
		assert(M.accept(b, cfg, 0.2, 1), "network invariant")
		assert(M.accept(a, cfg, 0.5, 3), "network invariant")
		assert(not M.accept(a, cfg, 1, 3), "network invariant")
	end)
end
