--!strict
local M = require("./shared")
local cfg = { need = 100, growth = 4, bonus = 1 }
return function(t: any)
	t.test("each new start asks for more and helps more", function()
		t.expect(M.need(0, 100, 4)).toBe(100)
		t.expect(M.need(2, 100, 4)).toBe(1600)
		t.expect(M.need(500, 100, 4)).toBe(1e15)
		t.expect(M.factor(0, 1)).toBe(1)
		t.expect(M.factor(3, 0.5)).toBe(2.5)
	end)
	t.test("it needs the strength, resets it once and keeps the rest", function()
		local d: any = { power = 99, coins = 7, stage = 3 }
		local function clear(x: any)
			x.stage = 0
		end
		t.expect(M.rebirth(d, 0, cfg, { clear })).toBe(false)
		t.expect(d.stage).toBe(3)
		d.power = 100
		t.expect(M.rebirth(d, 0, cfg, { clear })).toBe(true)
		t.expect(d.rebirths).toBe(1)
		t.expect(d.power).toBe(0)
		t.expect(d.stage).toBe(0)
		t.expect(d.coins).toBe(7)
		t.expect(M.rebirth(d, 0, cfg, {})).toBe(false)
	end)
end
