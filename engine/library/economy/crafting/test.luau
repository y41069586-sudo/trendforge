--!strict
local M = require("./shared")
return function(t: any)
	local recipe = { coins = 5, needs = { { item = "wood", amount = 2 }, { item = "iron", amount = 1 } } }
	t.test("all or nothing is taken", function()
		local d: any = { items = { wood = 9 }, wallet = { Coins = 50 } }
		t.expect(M.take(d, recipe)).toBe(false)
		t.expect(d.items.wood).toBe(9)
		d.items.iron = 1
		t.expect(M.take(d, recipe)).toBe(true)
		t.expect(d).toEqual({ items = { wood = 7 }, wallet = { Coins = 45 } })
	end)
	t.test("coins count too", function()
		t.expect(M.take({ items = { wood = 2, iron = 1 } }, recipe)).toBe(false)
	end)
end
