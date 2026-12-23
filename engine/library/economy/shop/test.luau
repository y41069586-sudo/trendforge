--!strict
local M = require("./shared")

return function(t: any)
	t.test("one purchase per upgrade", function()
		local d = {}
		t.expect(M.upgrade(d, "x")).toBe(true)
		t.expect(M.upgrade(d, "x")).toBe(false)
	end)
	t.test("ranks rise with the price", function()
		t.expect(M.rank(1, 7).name).toBe("Common")
		t.expect(M.rank(7, 7).name).toBe("Secret")
		t.expect(M.rank(1, 1).name).toBe("Rare")
		local last = 0
		for i = 1, 6 do
			local at = table.find(M.ranks, M.rank(i, 6))
			t.expect(at >= last).toBe(true)
			last = at
		end
	end)
end
