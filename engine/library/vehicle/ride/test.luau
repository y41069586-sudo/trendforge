--!strict
local M = require("./shared") :: any
return function(t: any)
	local k = { speed = 40, pull = 30, turn = 160, lean = 14 }
	local function new(): any
		return { yaw = 0, v = 0, rise = 0, lean = 0, air = false }
	end
	local function go(s: any, way: Vector3, seconds: number)
		for _ = 1, math.floor(seconds * 60) do
			M.steer(s, way, k, 1 / 60)
		end
	end
	t.test("it gets to its speed and stops again", function()
		local s = new()
		go(s, Vector3.new(0, 0, -1), 3)
		assert(math.abs(s.v - 40) < 0.5 and math.abs(s.yaw) < 1e-6, `Speed {s.v}`)
		go(s, Vector3.zero, 3)
		assert(s.v == 0, "It rolls for ever")
	end)
	t.test("it turns to where one wants to go, on the shorter side", function()
		for _, way in { Vector3.new(1, 0, 0), Vector3.new(-1, 0, 0), Vector3.new(0.7, 0, 0.7), Vector3.new(0, 0, 1) } do
			local s = new()
			go(s, way, 4)
			assert(M.way(s.yaw):Dot(way.Unit) > 0.999 and s.v > 38, "It goes somewhere else")
			assert(math.abs(s.lean) < 0.01, "It leans when it goes straight")
		end
		local s = new()
		go(s, Vector3.new(0, 0, -1), 2)
		go(s, Vector3.new(-1, 0, 0), 0.25)
		assert(s.yaw > 0 and s.lean > 0, "It leans out of the bend")
	end)
	t.test("it jumps once, comes down and follows the ground", function()
		local s, high = new(), 0
		local top = 0
		M.rise(s, 0, 45, 1 / 60)
		for _ = 1, 120 do
			high += s.rise / 60
			top = math.max(top, high)
			M.rise(s, high, 45, 1 / 60)
			if not s.air then
				break
			end
		end
		assert(top > 6 and top < 12 and not s.air or s.rise == 45, `It jumps {top}`)
		s = new()
		high = 1
		for _ = 1, 60 do
			high += M.rise(s, high, nil, 1 / 60) / 60
		end
		assert(math.abs(high) < 0.05, "It does not stand on the ground")
		M.rise(s, nil, nil, 0.1)
		assert(s.rise < 0 and s.air, "Over nothing it falls")
	end)
	t.test("upgrades add up", function()
		local sum = M.sum({ a = { speed = 1.5 }, b = { speed = 2, turn = 1.1 } })
		assert(sum.speed == 3 and sum.turn == 1.1 and sum.pull == 1, "Wrong sum")
	end)
end
