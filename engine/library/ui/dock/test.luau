--!strict
local M = require("./shared")

return function(t: any)
	t.test("icons keep every brick and stay inside their field", function()
		for name, lines in M.icons do
			local bricks, drawn = 0, 0
			for _, line in lines do
				for i = 1, 8 do
					bricks += if string.sub(line, i, i) == "#" then 1 else 0
				end
			end
			for _, r in M.runs(name) do
				drawn += r.w
				t.expect(r.x >= 0 and r.x + r.w <= 8 and r.y >= 0 and r.y < 8).toBe(true)
			end
			t.expect(drawn).toBe(bricks)
		end
	end)
	t.test("buttons fill two columns", function()
		local x, y = M.place(4, 50, 8)
		t.expect(x).toBe(-58)
		t.expect(y).toBe(58)
	end)
end
