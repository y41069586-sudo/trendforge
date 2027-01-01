--!strict
local M = require("./shared")
return function(t: any)
	local entries = { { weight = 90 }, { weight = 10, rare = true } }
	t.test("shown odds are the real ones", function()
		t.expect(M.odds(entries, 1)).toEqual({ 90, 10 })
		local rare = 0
		for i = 0, 999 do
			rare += if M.roll(entries, 1, i / 1000, 0, 0).rare then 1 else 0
		end
		t.expect(rare).toBe(100)
	end)
	t.test("luck lifts rare ones only", function()
		t.expect(M.odds(entries, 2)[2]).toBeCloseTo(18.18, 0.01)
	end)
	t.test("after enough tries a rare one is sure", function()
		local e, missed = M.roll(entries, 1, 0, 8, 10)
		t.expect(e.rare).toBeNil()
		t.expect(missed).toBe(9)
		e, missed = M.roll(entries, 1, 0, 9, 10)
		t.expect(e.rare).toBe(true)
		t.expect(missed).toBe(0)
	end)
end
