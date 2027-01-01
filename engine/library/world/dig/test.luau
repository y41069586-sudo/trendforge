--!strict
local M = require("./shared")
local kit = require("../../core/kit/shared")
return function(t: any)
	local cfg = { layers = { { key = "soil", from = 0 }, { key = "stone", from = 5 } }, ores = { { key = "gold", from = 6, till = 20, chance = 0.1 } } }
	t.test("layers by depth, the same ground each time", function()
		t.expect(M.what(cfg, 2, 1, 1, 7, kit.hash).key).toBe("soil")
		t.expect(M.what(cfg, 9, 4, 4, 7, kit.hash).key).toBe(M.what(cfg, 9, 4, 4, 7, kit.hash).key)
	end)
	t.test("rare things are as rare as they say", function()
		local n = 0
		for x = 1, 60 do
			for z = 1, 60 do
				n += if M.what(cfg, 10, x, z, 3, kit.hash).key == "gold" then 1 else 0
			end
		end
		t.expect(n > 250 and n < 480).toBe(true)
	end)
end
