--!strict
local M = require("./shared")
return function(t: any)
	local function o(kind: string): any
		return { kind = kind, offset = 0, period = 2, reach = 10, size = Vector3.new(4, 4, 4) }
	end
	t.test("everything warns before it bites", function()
		for _, kind in { "crush", "spikes", "laser" } do
			local warned = false
			for i = 0, 100 do
				local pose = M.pose(o(kind), CFrame.new(), i * 0.02)
				if pose.on then
					break
				end
				warned = warned or pose.warn > 0.5
			end
			t.expect({ kind, warned }).toEqual({ kind, true })
		end
	end)
	t.test("the same time is the same place", function()
		t.expect(M.pose(o("slide"), CFrame.new(), 0.5).at.X).toBeCloseTo(10)
		t.expect(M.pose(o("slide"), CFrame.new(), 2.5).at.X).toBeCloseTo(10)
		t.expect(M.pose(o("crush"), CFrame.new(), 0).at.Y).toBe(10)
		t.expect(M.pose(o("crush"), CFrame.new(), 1.3).at.Y).toBe(0)
	end)
	t.test("touching counts the width of a body", function()
		t.expect(M.touches(CFrame.new(), Vector3.new(4, 4, 4), Vector3.new(3, 2, 0), 1.2)).toBe(true)
		t.expect(M.touches(CFrame.new(), Vector3.new(4, 4, 4), Vector3.new(4, 2, 0), 1.2)).toBe(false)
	end)
end
