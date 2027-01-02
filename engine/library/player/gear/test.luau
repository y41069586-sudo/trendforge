--!strict
local M = require("./shared")
return function(t: any)
	local cfg = { spread = 0.1, step = 0.1, cost = 100, growth = 1.5 }
	local sword = { stats = { damage = 1.2, taken = 1 } }
	t.test("rarer, better rolled and higher pieces are stronger", function()
		t.expect(M.stats(sword, { factor = 1 }, 0.5, 1, cfg).damage).toBeCloseTo(1.2)
		t.expect(M.stats(sword, { factor = 2 }, 1, 1, cfg).damage).toBeCloseTo(1.44)
		t.expect(M.stats(sword, { factor = 1 }, 0.5, 6, cfg).damage).toBeCloseTo(1.3)
		t.expect(M.stats(sword, { factor = 1 }, 0.5, 1, cfg).taken).toBeNil()
	end)
	t.test("armour never heals", function()
		t.expect(M.stats({ stats = { taken = 0.5 } }, { factor = 9 }, 1, 20, cfg).taken).toBe(0.1)
	end)
	t.test("words say what it does", function()
		t.expect(M.words({ damage = 1.25, taken = 0.9 }, { taken = "damage taken" })).toBe("+25% damage, -10% damage taken")
		t.expect(M.price(cfg, { factor = 2 }, 3)).toBe(450)
	end)
end
