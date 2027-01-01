--!strict
local M = require("./shared")
return function(t: any)
	t.test("things bring money, unknown ones of old games nothing", function()
		t.expect(M.income({ "a", "a", "gone" }, { a = { income = 3 } }, 2)).toBe(12)
	end)
	t.test("away one earns less and not for ever", function()
		t.expect({ M.away(10, 60, 8, 0.5), M.away(10, 1e9, 8, 0.5), M.away(10, -5, 8, 0.5) }).toEqual({ 300, 144000, 0 })
	end)
	t.test("every stand has its own place on the base", function()
		local seen = {}
		for i = 1, 10 do
			local at = M.stand(i, 10, 30, 40)
			assert(math.abs(at.X) < 15 and math.abs(at.Z) < 20, "beside the base")
			for _, other in seen do
				assert((other - at).Magnitude > 5, "two stand in one place")
			end
			table.insert(seen, at)
		end
	end)
end
