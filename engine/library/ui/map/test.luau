--!strict
local M = require("./shared") :: any
return function(t: any)
	local function near(a: number, b: number): boolean
		return math.abs(a - b) < 1e-6
	end
	t.test("north up, and turned with the view", function()
		local x, y = M.place(50, 0, 0, 100)
		assert(near(x, 0.5) and near(y, 0), "East lies on the right")
		x, y = M.place(0, -50, 0, 100)
		assert(near(x, 0) and near(y, -0.5), "North lies above")
		-- Who looks to the west has the west above.
		x, y = M.place(-50, 0, math.pi / 2, 100)
		assert(near(x, 0) and near(y, -0.5), `The view does not look up: {x} {y}`)
	end)
	t.test("what lies outside is held at the edge", function()
		local x, y, out = M.hold(3, 4, true, 0.9)
		assert(out and near(x, 0.54) and near(y, 0.72), "Round")
		x, y, out = M.hold(3, 1, false, 0.9)
		assert(out and near(x, 0.9) and near(y, 0.3), "Square")
		assert(select(3, M.hold(0.5, 0.5, true, 0.9)) == false, "Inside stays")
	end)
	t.test("the compass shows what lies ahead in the middle", function()
		assert(near(M.strip(0, 0, -10, 120), 0), "North")
		assert(near(M.strip(0, 10, -10, 180), 0.5), "North east is on the right")
		assert(near(M.strip(math.pi / 2, -10, 0, 120), 0), "West")
		assert(M.strip(0, 0, 10, 120) == nil, "Behind is not on it")
	end)
	t.test("the biggest are drawn, the lowest first", function()
		local out = M.pack({ { 0, 0, 1, 1, 0, 5, "a" }, { 0, 0, 10, 10, 0, 9, "b" }, { 0, 0, 20, 20, 0, 0, "c" } }, 2)
		assert(#out == 2 and out[1][7] == "c" and out[2][7] == "b", "Wrong order")
		local x, z, half = M.bounds({ { 10, 0, 20, 10, math.pi / 2, 0, "a" } })
		assert(near(x, 10) and near(z, 0) and near(half, 10), "Wrong bounds")
	end)
end
