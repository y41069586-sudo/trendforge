--!strict
local M = require("./shared")

return function(t: any)
	t.test("no fabricated stats and zero is meaningful", function()
		t.expect(M.line({ HP = 4.8, Coins = 0 })).toBe("HP 4   Coins 0")
		t.expect(M.line({})).toBe("")
	end)
end
