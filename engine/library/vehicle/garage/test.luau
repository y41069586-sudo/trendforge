--!strict
local M = require("./shared")

return function(t: any)
	t.test("grid slots never overlap and stay behind the line", function()
		for _, width in { 14, 26, 40 } do
			local rows = {}
			for i = 1, 12 do
				local x, z = M.slot(i, width, 12)
				t.expect(z >= 14).toBe(true)
				for _, r in rows do
					t.expect(math.abs(r.x - x) >= 6 or math.abs(r.z - z) >= 12).toBe(true)
				end
				table.insert(rows, { x = x, z = z })
			end
		end
	end)
	t.test("every vehicle stands on a solid piece and is symmetric", function()
		for kind, pieces in M.models do
			t.expect(M.rest(kind) > 0.5).toBe(true)
			local lean = 0
			for _, p in pieces do
				lean += p.x * p.w * p.h * p.d
			end
			t.expect(math.abs(lean) < 1e-6).toBe(true)
		end
	end)
end
