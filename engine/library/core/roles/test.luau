--!strict
local M = require("./shared")
return function(t: any)
	local roles = { { key = "hunter", count = 1, share = 0, from = 2 }, { key = "medic", count = 0, share = 0.2, from = 5 }, { key = "runner", count = 0, share = 0, from = 0 } }
	local function many(list: { string }, key: string): number
		local n = 0
		for _, one in list do
			n += if one == key then 1 else 0
		end
		return n
	end
	t.test("counts, shares and the rest", function()
		local list = M.deal(10, roles, function()
			return 1
		end, math.random)
		t.expect({ many(list, "hunter"), many(list, "medic"), many(list, "runner") }).toEqual({ 1, 2, 7 })
		t.expect(many(M.deal(3, roles, function()
			return 1
		end, math.random), "medic")).toBe(0)
	end)
	t.test("luck decides, and somebody is always left over", function()
		t.expect(M.deal(3, roles, function(i)
			return if i == 2 then 1 else 0
		end, math.random)[2]).toBe("hunter")
		t.expect(many(M.deal(2, { { key = "a", count = 9, share = 0, from = 0 }, roles[3] }, function()
			return 1
		end, math.random), "runner")).toBe(1)
	end)
	t.test("the last side wins", function()
		t.expect(M.left({ a = 2, b = 1 })).toBe(nil)
		t.expect(M.left({ a = 2, b = 0 })).toBe("a")
		t.expect(M.left({ a = 0, b = 0 })).toBe("")
	end)
end
