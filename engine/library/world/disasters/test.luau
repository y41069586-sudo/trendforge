--!strict
local M = require("./shared") :: any
return function(t: any)
	t.test("a surface climbs, stays and sinks", function()
		assert(M.level(0) == 0 and M.level(0.6) == 1 and M.level(1) == 0 and M.level(0.2) < M.level(0.3), "Wrong level")
	end)
	t.test("a whirl stays on the map and moves steadily", function()
		for i = 0, 400 do
			local a, b = M.whirl(3, i / 4, 100), M.whirl(3, i / 4 + 0.25, 100)
			assert(a.Magnitude <= 107 and (a - b).Magnitude < 12, "It jumps or leaves")
		end
	end)
	t.test("a wave goes from one end to the other", function()
		local way, from = M.wave(0.3, 0, 50)
		local _, to = M.wave(0.3, 1, 50)
		assert(math.abs(way.Magnitude - 1) < 1e-6 and from == -50 and to == 50 and M.crest(0) == 0 and M.crest(0.5) == 1, "Wrong wave")
	end)
	t.test("not the same twice in a row", function()
		local kinds = { { key = "a", weight = 5 }, { key = "b", weight = 1 }, { key = "c", weight = 0 } }
		for i = 0, 9 do
			assert(M.next(kinds, "a", i / 10).key == "b" and M.next(kinds, "b", i / 10).key == "a", "The same twice, or one that never comes")
		end
		assert(M.next({ kinds[1] }, "a", 0.5).key == "a", "One alone comes again")
	end)
end
