--!strict
local M = require("./shared") :: any
return function(t: any)
	local things = { { key = "a", changes = { "gone", "big" } }, { key = "b", changes = { "twice" } } }
	t.test("draws what may happen and not the same again", function()
		local seed = 3
		local function roll(): number
			seed = (seed * 16807) % 2147483647
			return seed / 2147483647
		end
		local seen, before = {}, nil
		for _ = 1, 200 do
			local one = M.draw(things, 1, before, roll)
			assert(one and not (before and one.thing == before.thing and one.change == before.change), "The same again")
			seen[one.thing .. one.change] = true
			before = one
		end
		assert(seen.agone and seen.abig and seen.btwice, "Something never happens")
		assert(M.draw(things, 0, nil, roll) == nil and M.draw({}, 1, nil, roll) == nil, "Something out of nothing")
	end)
	t.test("every change can be seen", function()
		local at = CFrame.new(5, 0, 5)
		assert(#M.stand("gone", at, 0) == 0 and #M.stand("twice", at, 0) == 2 and M.scale("big") > 1.3 and M.scale("small") < 0.7, "Wrong number or size")
		assert((M.stand("moved", at, 0)[1].Position - at.Position).Magnitude > 2 and M.stand("turned", at, 0)[1].LookVector:Dot(at.LookVector) < -0.9, "Nobody would see it")
		local dyed = M.dye({ "box|0,1,0|1,1,1|7c5a3a|Wood", "box|0,1,0|1,1,1|ffffff|Wood" }, "7c5a3a", "#d92c2c")
		assert(dyed[1] == "box|0,1,0|1,1,1|d92c2c|Wood" and dyed[2] == "box|0,1,0|1,1,1|ffffff|Wood", "Wrong colour")
		assert(M.stand("", at, 9)[1] == at, "As always is as always")
	end)
end
