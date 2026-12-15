--!strict
local M = require("./shared")

return function(t: any)
	t.test("speed cap and symmetric return", function()
		t.expect(M.duration(100, 1, 25)).toBe(4)
		t.expect(M.phase(4, 4)).toBe(1)
		t.expect(M.phase(6, 4)).toBe(0.5)
		t.expect(M.phase(8, 4)).toBe(0)
	end)
end
