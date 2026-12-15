--!strict
local M = require("./shared")

return function(t: any)
	t.test("late join and slot release", function()
		local a = M.new(1)
		a.set("1", "join")
		a.set("1", "down")
		a.advance("exit", 2)
		a.set("2", "join")
		t.expect(a.snapshot().members["2"]).toBe("spectating")
		a.set("1", "leave")
		a.set("2", "alive")
		t.expect(a.snapshot().progress.exit).toBe(2)
		t.expect(a.snapshot().members).toEqual({ ["2"] = "alive" })
	end)
	t.test("50 independent slots and detached snapshots", function()
		local a = M.new(50)
		for i = 1, 50 do
			a.set(tostring(i), "join")
		end
		local first = a.snapshot()
		a.set("50", "down")
		t.expect(first.members["50"]).toBe("alive")
		t.expect(a.snapshot().revision).toBe(51)
	end)
end
