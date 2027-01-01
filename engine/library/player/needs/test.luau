--!strict
local M = require("./shared")
return function(t: any)
	t.test("it drains, faster when running, and places fill it", function()
		t.expect(M.drain(50, 60, 10, 1, 0)).toBe(40)
		t.expect(M.drain(50, 60, 10, 2, 0)).toBe(30)
		t.expect(M.drain(50, 10, 6, 1, 3)).toBe(79)
		t.expect(M.drain(1, 60, 10, 1, 0)).toBe(0)
	end)
	t.test("low comes before empty", function()
		t.expect({ M.state(60, 25), M.state(20, 25), M.state(0, 25) }).toEqual({ 0, 1, 2 })
	end)
end
