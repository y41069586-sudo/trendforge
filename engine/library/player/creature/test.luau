--!strict
local M = require("./shared") :: any

return function(t: any)
	t.test("six legs always stand on three", function()
		local beats = M.beats({ "LegL", "LegR", "LegL", "LegR", "LegL", "LegR", "Head" })
		local up = 0
		for i = 1, 6 do
			up += beats[i]
		end
		assert(up == 3, "Three legs step while three stand")
		assert(beats[1] ~= beats[2] and beats[1] ~= beats[3], "Neighbours never step at once")
		assert(beats[7] == 0, "A head does not step")
	end)
	t.test("legs swing only while it walks", function()
		local _, still, lift = M.turn("LegL", 0, 0.25, 0, 0, 3)
		assert(still == 0 and lift == 0, "Whoever stands does not move the legs")
		local _, a = M.turn("LegL", 0, 0.25, 1, 0, 3)
		local _, b = M.turn("LegL", 1, 0.25, 1, 0, 3)
		assert(math.abs(a + b) < 1e-6 and math.abs(a) > 20, "The other three swing against it")
	end)
	t.test("front limbs go up to hold something", function()
		local up = M.turn("ArmR", 0, 0, 0, 1, 0)
		assert(up == 150, "Both arms overhead")
		local _, walk = M.turn("ArmR", 0, 0.25, 1, 0, 0)
		assert(math.abs(walk) > 20, "Empty ones walk along")
	end)
	t.test("a body pushed close to the view makes room", function()
		assert(M.clear(14, 5) == 0 and M.clear(10, 5) == 0, "From where one plays it is solid")
		local half = M.clear(7.5, 5)
		assert(half > 0.2 and half < 0.9, "Closer one looks through it")
		assert(M.clear(4, 5) == 1 and M.clear(1, 0.2) == 1, "From within nothing of it is seen")
	end)
	t.test("it stands on the ground and is found by its name", function()
		assert(M.ground(2, 2) == 3, "Three studs below the middle of an avatar")
		assert(M.find({ { name = "ant" } }, "ant").name == "ant" and M.find({}, "ant") == nil, "By name")
	end)
end
