--!strict
local M = require("./shared")

return function(t: any)
	t.test("runway, rotation, cruise equilibrium and descent", function()
		local c = { takeoff = 45, speed = 100 }
		t.expect(M.forces(0, 1, 1, true, c)).toBe(0)
		t.expect(M.forces(45, 1, 1, true, c) > 1).toBe(true)
		t.expect({ M.forces(100, 1, 0, false, c) }).toEqual({ 1, 0 })
		t.expect(M.phase(80, false, -10, c)).toBe("descent")
		t.expect(M.phase(12, true, 0, c)).toBe("taxi")
	end)
end
