--!strict
local M = require("./shared")

return function(t: any)
	t.test("notification queue bounds", function()
		local q = {}
		for i = 1, 5 do
			M.push(q, i, 2)
		end
		t.expect(q).toEqual({ 4, 5 })
	end)
end
