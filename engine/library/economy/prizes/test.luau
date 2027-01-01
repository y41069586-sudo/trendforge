--!strict
local M = require("./shared")
return function(t: any)
	t.test("the words of the game come first, then plain ones", function()
		local looks = { { kind = "item", key = "wood", name = "Oak wood", icon = "wood", color = "#aa7744" } }
		t.expect(M.words(looks, { { kind = "coins", key = "", amount = 50 }, { kind = "item", key = "wood", amount = 1 }, { kind = "item", key = "iron", amount = 3 } })).toBe("50 coins, Oak wood, 3 iron")
	end)
	t.test("an effect is given for seconds", function()
		t.expect(M.words({}, { { kind = "effect", key = "haste", amount = 30 } })).toBe("haste 30s")
	end)
end
