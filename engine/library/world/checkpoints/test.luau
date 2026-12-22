--!strict
local M = require("./shared")

return function(t: any)
	t.test("gates count only in order and laps end the race", function()
		local run = M.new(4, true, 2)
		t.expect(M.pass(run, 3, 0)).toBeNil()
		t.expect(M.pass(run, 1, 10)).toBe("start")
		t.expect(M.pass(run, 3, 11)).toBeNil()
		for lap = 1, 2 do
			for gate = 2, 4 do
				t.expect(M.pass(run, gate, 11)).toBe("gate")
			end
			t.expect(M.pass(run, 1, 70)).toBe(if lap == 2 then "finish" else "lap")
		end
		t.expect(run.seconds).toBe(60)
		t.expect(M.pass(run, 1, 80)).toBe("start")
	end)
	t.test("driving backwards never scores", function()
		local run = M.new(4, true, 1)
		M.pass(run, 1, 0)
		for _, gate in { 4, 3 } do
			t.expect(M.pass(run, gate, 1)).toBeNil()
		end
		t.expect(run.next).toBe(2)
	end)
	t.test("an open course ends at its last gate and remembers the last one", function()
		local run = M.new(3, false, 3)
		M.pass(run, 1, 5)
		M.pass(run, 2, 9)
		t.expect(run.last).toBe(2)
		t.expect(M.pass(run, 3, 12)).toBe("finish")
		t.expect(run.seconds).toBe(7)
	end)
	t.test("a fast car cannot slip through a thin gate", function()
		t.expect(M.crossed(0, 1, -9, 2, 1, 9, 20, 12, 3)).toBe(true)
		t.expect(M.crossed(30, 1, -9, 30, 1, 9, 20, 12, 3)).toBe(false)
		t.expect(M.crossed(0, 1, 5, 0, 1, 9, 20, 12, 3)).toBe(false)
		-- A teleport across the map is not a drive through the gate.
		t.expect(M.crossed(0, 1, -90, 0, 1, 90, 20, 12, 3)).toBe(false)
	end)
	t.test("clock", function()
		t.expect(M.clock(75.26)).toBe("1:15.3")
		t.expect(M.clock(4)).toBe("0:04.0")
	end)
end
