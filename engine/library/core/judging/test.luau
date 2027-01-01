--!strict
local M = require("./shared")
return function(t: any)
	t.test("ten honest judges beat one friend", function()
		t.expect(M.score({ 4, 4, 5, 4, 5, 4, 5, 4, 4, 5 }, 5) > M.score({ 5 }, 5)).toBe(true)
		t.expect(M.score({}, 5)).toBe(3)
	end)
	t.test("whoever only gives one star is not counted", function()
		t.expect({ M.fair({ 1, 1, 1 }), M.fair({ 1, 1 }), M.fair({ 1, 3, 1 }) }).toEqual({ false, true, true })
	end)
end
