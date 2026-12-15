--!strict
local M = require("./shared")

return function(t: any)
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
end
