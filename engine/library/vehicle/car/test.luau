--!strict
local M = require("./shared")

return function(t: any)
	t.test("no runaway or stale driver input", function()
		local cfg = { speed = 50, turn = 1 }
		t.expect(M.drive(50, 1, 0, cfg)).toBe(0)
		local row = { driver = 2, at = 0, input = { gas = 1 } }
		t.expect(M.inputs(row, 1, 2).gas).toBe(0)
		t.expect(M.inputs(row, 0, 3).gas).toBe(0)
		t.expect(M.inputs(row, 0, 2).gas).toBe(1)
	end)
end
