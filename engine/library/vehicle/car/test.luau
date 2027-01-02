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
	t.test("weight: power comes slowly, letting go is faster", function()
		t.expect(M.ease(0, 1, 1, 0.1)).toBe(0.1)
		t.expect(M.ease(0.95, 1, 1, 0.1)).toBe(1)
		t.expect(math.abs(M.ease(1, 0, 1, 0.1) - 0.8) < 1e-9).toBe(true)
		t.expect(math.abs(M.ease(1, -1, 1, 0.1) - 0.8) < 1e-9).toBe(true)
	end)
	t.test("a tuned car is quicker, an untuned one is as it was", function()
		local cfg = { speed = 50, turn = 2 }
		t.expect(M.tuned(cfg, nil, nil)).toBe(cfg)
		t.expect(M.tuned(cfg, 1.5, nil).speed).toBe(75)
		t.expect(M.tuned(cfg, 1.5, nil).turn).toBe(2)
	end)
end
