--!strict
local M = require("./shared")
return function(t: any)
	t.test("equal values share a place, the next one is skipped", function()
		local list = M.places({ { name = "C", value = 5 }, { name = "A", value = 9 }, { name = "B", value = 9 } })
		t.expect({ list[1].place, list[2].place, list[3].place, list[3].name }).toEqual({ 1, 1, 3, "C" })
		t.expect(M.places({ { name = "A", value = 9 }, { name = "B", value = 3 } }, true)[1].name).toBe("B")
	end)
end
