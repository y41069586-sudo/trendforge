--!strict
local M = require("./shared")
return function(t: any)
	t.test("limbs are read from words", function()
		local list = M.limbs("LegL 1-4 -0.6,2,0;ArmR 5-9 1.4,4.5,0.1")
		t.expect(#list).toBe(2)
		t.expect(list[1].x).toBe(-0.6)
		t.expect(list[2].to).toBe(9)
	end)
	t.test("a limb without a joint is refused", function()
		local fine = pcall(M.limbs, "LegL 1-4")
		t.expect(fine).toBe(false)
	end)
end
