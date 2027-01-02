--!strict
local M = require("./shared")
return function(t: any)
	t.test("best of several", function()
		t.expect({ M.needs(1), M.needs(3), M.needs(5) }).toEqual({ 1, 2, 3 })
		t.expect(M.winner({ 1, 2 }, 3)).toBe(2)
		t.expect(M.winner({ 1, 1 }, 3)).toBe(nil)
	end)
	t.test("fair numbers only", function()
		t.expect({ M.ready(1, 1, 2), M.ready(2, 1, 2), M.ready(3, 3, 2), M.ready(0, 0, 2) }).toEqual({ true, false, false, false })
	end)
end
