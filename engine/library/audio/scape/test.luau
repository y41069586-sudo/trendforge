--!strict
local M = require("./shared")
return function(t: any)
	t.test("every place has its ground, elsewhere the common one", function()
		local rows = { { area = "", key = "Night", loud = 1 }, { area = "Hall", key = "Hum", loud = 1 } }
		t.expect((M.ground(rows, "Hall") :: any).key).toBe("Hum")
		t.expect((M.ground(rows, "Yard") :: any).key).toBe("Night")
		t.expect((M.ground(rows, "") :: any).key).toBe("Night")
		t.expect(M.ground({ rows[2] }, "Yard") == nil).toBe(true)
	end)
	t.test("a step belongs to its floor, a door to its kind", function()
		local rows = { { materials = {}, key = "Any", loud = 1 }, { materials = { "Wood", "WoodPlanks" }, key = "Board", loud = 1 } }
		t.expect((M.step(rows, "Wood") :: any).key).toBe("Board")
		t.expect((M.step(rows, "Grass") :: any).key).toBe("Any")
		local doors = { { kind = "", open = true, key = "Creak", loud = 1 }, { kind = "gate", open = true, key = "Iron", loud = 1 } }
		t.expect((M.door(doors, "gate", true) :: any).key).toBe("Iron")
		t.expect((M.door(doors, "door", true) :: any).key).toBe("Creak")
		t.expect(M.door(doors, "door", false) == nil).toBe(true)
	end)
	t.test("danger far away and danger close are two sounds", function()
		local far, near = M.danger(0.2, false)
		t.expect(far > 0.3 and near == 0).toBe(true)
		far, near = M.danger(0.9, true)
		t.expect(near > 0.8 and far < near).toBe(true)
		far, near = M.danger(0, false)
		t.expect(far == 0 and near == 0).toBe(true)
	end)
	t.test("no step is exactly like the one before", function()
		for i = 1, 20 do
			t.expect(math.abs(M.vary(i) - M.vary(i + 1)) > 0.005 and math.abs(M.vary(i) - 1) < 0.08).toBe(true)
		end
	end)
end
