--!strict
local M = require("./shared")

return function(t: any)
	t.test("buttons fill two columns, three on a phone", function()
		local x, y = M.place(4, 50, 8, 2)
		t.expect(x).toBe(-58)
		t.expect(y).toBe(58)
		t.expect(M.columns(375)).toBe(3)
		t.expect(M.columns(720)).toBe(2)
	end)
end
