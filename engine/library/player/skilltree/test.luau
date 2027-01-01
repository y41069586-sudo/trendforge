--!strict
local M = require("./shared")
return function(t: any)
	local nodes = { { key = "a", cost = 1, most = 2, needs = {}, stats = { damage = 1.1 } }, { key = "b", cost = 3, most = 1, needs = { "a" }, stats = { health = 1.5 } } }
	t.test("a way through the tree", function()
		t.expect(M.why(nodes, {}, "b", 9)).toBe("needs")
		t.expect(M.why(nodes, { a = 1 }, "b", 2)).toBe("points")
		t.expect(M.why(nodes, { a = 1 }, "b", 3)).toBeNil()
		t.expect(M.why(nodes, { a = 2 }, "a", 9)).toBe("full")
	end)
	t.test("what is spent and what it does", function()
		t.expect(M.free(nodes, { a = 2, b = 1 }, 10)).toBe(5)
		t.expect(M.total(nodes, { a = 2, b = 1 }).damage).toBeCloseTo(1.2)
		t.expect(M.total(nodes, { a = 2, b = 1 }).health).toBe(1.5)
	end)
end
