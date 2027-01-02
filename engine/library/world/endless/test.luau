--!strict
local M = require("./shared") :: any
return function(t: any)
	local pieces = { { key = "a", weight = 1, start = 0 }, { key = "b", weight = 3, start = 100 } }
	t.test("harder pieces come later", function()
		local n = 0
		for i = 1, 300 do
			assert(M.pick(pieces, 50, M.roll(1, i, 1)).key == "a", "Too early")
			n += if M.pick(pieces, 100, M.roll(1, i, 1)).key == "b" then 1 else 0
		end
		assert(n > 180 and n < 270, `{n} of 300 instead of 225`)
	end)
	t.test("the same place is always the same", function()
		assert(M.roll(5, 9, 2) == M.roll(5, 9, 2) and M.roll(5, 9, 2) ~= M.roll(5, 10, 2), "No way to rebuild it")
	end)
	t.test("pieces fit together", function()
		local at = CFrame.new(0, 0, 0)
		for _ = 1, 4 do
			at = M.next(at, { rise = 1, long = 10, turn = 90 })
		end
		assert((at.Position - Vector3.new(0, 4, 0)).Magnitude < 1e-3, "Four turns are a circle")
		local right = M.next(M.next(CFrame.new(), { rise = 0, long = 10, turn = 90 }), { rise = 0, long = 10, turn = 0 })
		assert(right.Position.X > 9, "It turns to the right")
	end)
	t.test("things stand on their piece", function()
		local piece = { long = 30, wide = 12, rise = 3, things = { { key = "x", chance = 1, places = 5, high = 1, start = 0 }, { key = "y", chance = 1, places = 1, high = 0, start = 500 } } }
		local list = M.things(piece, 20, function(salt)
			return M.roll(2, 3, salt)
		end)
		assert(#list == 5, "Too many or too early")
		for _, one in list do
			assert(one.at.Z < 0 and one.at.Z > -30 and math.abs(one.at.X) <= 4.5, "Beside it")
		end
	end)
	t.test("milestones and speed", function()
		assert(M.stones(90, 210, 100) == 2 and M.stones(0, 99, 100) == 0 and M.stones(0, 500, 0) == 0, "Wrong number")
		assert(M.speed({ speed = 10, more = 2 }, 200) == 14 and M.speed({ speed = 0, more = 2 }, 200) == 0, "Wrong speed")
	end)
end
