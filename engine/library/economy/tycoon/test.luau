--!strict
local M = require("./shared")

return function(t: any)
	t.test("bonus grows faster than prices but stays bounded", function()
		local cfg = { base = 5, levels = 8, bonusLevels = 12 }
		local start, price = M.quote({ level = 8 }, cfg)
		local late, cost = M.quote({ rebirth = 12, level = 8 }, cfg)
		t.expect(late > start).toBe(true)
		t.expect(cost / late < price / start).toBe(true)
		t.expect(cost / late > price / start * 0.8).toBe(true)
		t.expect({ M.quote({ rebirth = 500, level = 8 }, cfg) }).toEqual({ late, cost })
	end)
	t.test("simulate first rebirth without initial currency", function()
		local d, c = {}, { base = 5, levels = 6 }
		local coins = 0
		t.expect(M.advance(d, c, true)).toBe(false)
		for _ = 1, 200 do
			local n, price = M.quote(d, c)
			coins += n
			if coins >= price then
				coins -= price
				M.advance(d, c, d.level == 6)
			end
		end
		t.expect((d.rebirth or 0) > 0).toBe(true)
	end)
	t.test("the goal only asks for an upgrade that can be paid", function()
		local c = { base = 5, levels = 6 }
		local _, _, pad = M.goal({}, false, 0, c)
		t.expect(pad).toBe("claim")
		local text, _, none = M.goal({}, true, 10, c)
		t.expect(text).toBe("Earn 25 coins (10/25)")
		t.expect(none).toBe("")
		_, _, pad = M.goal({}, true, 25, c)
		t.expect(pad).toBe("upgrade")
		_, _, pad = M.goal({ level = 6 }, true, 9999, c)
		t.expect(pad).toBe("rebirth")
	end)
end
