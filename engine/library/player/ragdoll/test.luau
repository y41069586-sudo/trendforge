--!strict
local M = require("./shared")
return function(t: any)
	t.test("only deep falls knock somebody over", function()
		t.expect({ M.fall(10, 20, 1) }).toEqual({ false, 0 })
		t.expect({ M.fall(30, 20, 2) }).toEqual({ true, 20 })
		t.expect({ M.fall(900, 0, 2) }).toEqual({ false, 0 })
	end)
end
