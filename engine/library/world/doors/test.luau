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
end
