--!strict
local M = require("./shared")
local kit = require("../../core/kit/shared")
return function(t: any)
	local cards = { { key = "a", most = 2, needs = "", weight = 1, stats = { damage = 1.5 } }, { key = "b", most = 1, needs = "", weight = 1, stats = {} }, { key = "c", most = 1, needs = "a", weight = 1, stats = {} } }
	local function roll(): number
		return 0.5
	end
	t.test("three different ones that one can still have", function()
		t.expect(#M.draw(cards, {}, 3, kit.pick, roll)).toBe(2)
		t.expect(#M.draw(cards, { a = 1 }, 3, kit.pick, roll)).toBe(3)
		t.expect(#M.draw(cards, { a = 2, b = 1 }, 3, kit.pick, roll)).toBe(1)
	end)
	t.test("the same card twice works twice", function()
		t.expect(M.total(cards, { a = 2 }).damage).toBeCloseTo(2.25)
	end)
end
