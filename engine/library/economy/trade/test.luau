--!strict
local M = require("./shared")
return function(t: any)
	local egg, gold = { kind = 1 }, { kind = 1, coat = "Golden" }
	t.test("a pen gives and gets, or stays as it is", function()
		local pen: any = { egg, gold, { kind = 3 } }
		local out: any = M.exchange(pen, { [2] = gold }, { { kind = 9 } }, 3)
		t.expect(#out).toBe(3)
		t.expect(out[3].kind).toBe(9)
		t.expect(#pen).toBe(3)
		-- Not the find that was shown, or no room.
		t.expect(M.exchange(pen, { [1] = gold }, {}, 3)).toBe(nil)
		t.expect(M.exchange(pen, { [7] = egg }, {}, 3)).toBe(nil)
		t.expect(M.exchange(pen, {}, { egg }, 3)).toBe(nil)
	end)
	t.test("a change takes both confirmations back", function()
		local d = M.deal(0)
		t.expect(M.agree(d, 1, 1, 9, 2)).toBe(false)
		t.expect(M.put(d, 1, 1, egg, 1, 10)).toBe(true)
		t.expect(M.put(d, 1, 2, egg, 1, 10)).toBe(false)
		t.expect(M.agree(d, 2, d.version, 11, 2)).toBe(false)
		t.expect(M.agree(d, 2, d.version, 12, 2)).toBe(true)
		local seen = d.version
		M.put(d, 1, 1, nil, 1, 13)
		t.expect(d.ready[2]).toBe(false)
		t.expect(M.agree(d, 2, seen, 20, 2)).toBe(false)
	end)
end
