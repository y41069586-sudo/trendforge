--!strict
local M = require("./shared")

return function(t: any)
	t.test("independent requirements and single activation", function()
		local d = { key = "a", lever = "b", code = "321" }
		local keys, levers = { a = true }, { b = true }
		t.expect(M.unlock(d, {}, levers, "321")).toBe(false)
		t.expect(M.unlock(d, keys, {}, "321")).toBe(false)
		t.expect(M.unlock(d, keys, levers, "123")).toBe(false)
		t.expect(M.unlock(d, keys, levers, "321")).toBe(true)
		t.expect(M.unlock(d, keys, levers, "321")).toBe(false)
	end)
	t.test("team key ring is shared, personal rings are not", function()
		local rings = {}
		M.ring(rings, "p1", true).card = true
		t.expect(M.ring(rings, "p2", true).card).toBe(true)
		local own = {}
		M.ring(own, "p1", false).card = true
		t.expect(M.ring(own, "p2", false).card).toBeNil()
	end)
	t.test("hinge sits on the wider edge", function()
		local x, z, axis = M.hinge(8, 1)
		t.expect(x).toBe(-4)
		t.expect(z).toBe(0)
		t.expect(axis).toBe("x")
		x, z, axis = M.hinge(1, 8)
		t.expect(x).toBe(0)
		t.expect(z).toBe(-4)
		t.expect(axis).toBe("z")
	end)
end
