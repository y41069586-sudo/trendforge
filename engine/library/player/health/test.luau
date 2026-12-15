--!strict
local M = require("./shared")

return function(t: any)
	t.test("lethal damage preserves a revivable character", function()
		t.expect({ M.hit(10, 9) }).toEqual({ 1, false })
		t.expect({ M.hit(10, 10) }).toEqual({ 1, true })
		t.expect(function()
			M.hit(100, -1)
		end).toThrow("bad damage")
	end)
	t.test("only living teammates", function()
		local states = { "alive", "down", "spectating" }
		t.expect(M.canHelp(1, 2, states)).toBe(true)
		t.expect(M.canHelp(2, 2, states)).toBe(false)
		t.expect(M.canHelp(3, 2, states)).toBe(false)
	end)
end
