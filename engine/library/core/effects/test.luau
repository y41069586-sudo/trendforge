--!strict
local M = require("./shared")
return function(t: any)
	local kinds = M.kinds({ { key = "sticky", name = "Sticky", seconds = 2, most = 1, speed = 0.5, heal = 0, tag = "none" } })
	t.test("two slow ones are not twice as slow, good and bad multiply", function()
		local list: any = {}
		M.give(list, kinds.slow, 0, nil, nil)
		M.give(list, kinds.sticky, 0, nil, nil)
		t.expect(M.total(list, kinds).speed).toBe(0.5)
		M.give(list, kinds.haste, 0, nil, nil)
		t.expect(M.total(list, kinds).speed).toBeCloseTo(0.7)
	end)
	t.test("stacks grow up to the most and last from the latest", function()
		local list: any = {}
		for i = 1, 5 do
			t.expect(M.give(list, kinds.burn, i, nil, "me")).toBe(i == 1)
		end
		t.expect(list.burn.stacks).toBe(3)
		t.expect(M.total(list, kinds).heal).toBe(-12)
		t.expect(#M.ended(list, 8.9)).toBe(0)
		t.expect(#M.ended(list, 9)).toBe(1)
		t.expect(next(list)).toBeNil()
	end)
	t.test("lasting bonuses count beside them, tags are known", function()
		local list: any = {}
		M.give(list, kinds.stun, 0, 1, nil)
		local all = M.total(list, kinds, { sword = { damage = 2 }, hat = { damage = 1.5 } })
		t.expect(all.damage).toBe(3)
		t.expect(all.tags.stun).toBe(true)
		t.expect(all.speed).toBe(0)
	end)
end
