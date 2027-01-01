--!strict
local M = require("./shared")
return function(t: any)
	t.test("only what stands on the card can be answered", function()
		local spec = { choices = { { key = "a" }, { key = "b", off = true } }, cells = { { key = "3" } } }
		t.expect({ M.allowed(spec, "a"), M.allowed(spec, "b"), M.allowed(spec, "3"), M.allowed(spec, "close"), M.allowed(spec, "x") }).toEqual({ true, false, true, false, false })
		t.expect(M.allowed({ field = "Your answer" }, "anything")).toBe(true)
		t.expect(M.allowed({ field = "Your answer" }, string.rep("x", 81))).toBe(false)
	end)
	t.test("a new score does not build the card again, a new choice does", function()
		local a = { title = "A", sides = { { name = "Red", score = 1 } } }
		t.expect(M.same(a, { title = "B", sides = { { name = "Red", score = 2 } } })).toBe(true)
		t.expect(M.same(a, { title = "B", sides = { { name = "Red", score = 2 } }, choices = { { key = "x" } } })).toBe(false)
	end)
	t.test("buttons break into rows", function()
		local each, wide = M.wrap(5, 300, 90, 8)
		t.expect({ each, wide }).toEqual({ 3, 94 })
	end)
end
