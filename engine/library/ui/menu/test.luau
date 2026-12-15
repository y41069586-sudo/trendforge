--!strict
local M = require("./shared")

return function(t: any)
	t.test("page preserves original choice indices and wraps", function()
		local indices, nextPage = M.page(8, 3, 3)
		t.expect(indices).toEqual({ 7, 8 })
		t.expect(nextPage).toBe(1)
	end)
end
