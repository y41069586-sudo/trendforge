--!strict
local M = require("./shared")

return function(t: any)
	t.test("overlapping priority sounds duck only once", function()
		local c = { volume = 0.8, duck = 0.25 }
		t.expect(M.gain(c, 2)).toBeCloseTo(0.2)
		t.expect(M.gain(c, 0)).toBeCloseTo(0.8)
	end)
end
