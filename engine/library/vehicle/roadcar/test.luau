--!strict
local M = require("./shared") :: any

return function(t: any)
	t.test("a car drives, stops at walls and follows a way", function()
		local c = { top = 60, pull = 20, long = 13, wide = 5.6 }
		local function open(): number?
			return nil
		end
		local s = M.new(0, 0, 0, 0)
		for _ = 1, 150 do
			M.step(s, 1 / 30, 0, 1, c, open)
		end
		assert(s.v > 40 and s.v <= 60 and s.z < -100 and math.abs(s.x) < 0.01, "It drives straight ahead to -z")
		for _ = 1, 60 do
			M.step(s, 1 / 30, 1, 0.2, c, open)
		end
		assert(s.yaw > 0.2 and s.x > 0, "Steering right turns to the right")
		-- A wall stops it, whatever the driver does.
		s = M.new(0, 0, 0, 0)
		local hits = 0
		for _ = 1, 300 do
			if M.step(s, 1 / 30, 0, 1, c, function(_, _, far): number?
				local room = 100 + s.z
				return if room < far then room else nil
			end) > 6 then
				hits += 1
			end
		end
		assert(hits >= 1 and s.z > -100, "Nobody drives through a wall")
		for _ = 1, 90 do
			M.step(s, 1 / 30, 0, -1, c, open)
		end
		assert(s.v < 0, "It can back out again")
		-- The dials show what the car does.
		assert(M.shown("speed", 0, 60, 0) == 0 and M.shown("speed", -30, 60, 0) == 0.5 and M.shown("speed", 90, 60, 0) == 1, "Speed")
		assert(M.shown("revs", 14, 60, 0) > M.shown("revs", 16, 60, 0), "The next gear lets the revs fall")
		for v = 0, 80 do
			local revs = M.shown("revs", v, 60, v)
			assert(revs >= 0 and revs <= 1, "Revs stay on the dial")
		end
		-- A careful driver follows a way around corners to its end.
		local path = M.path({ { 0, 0, 0 }, { 0, 0, -200 }, { 240, 0, -200 }, { 240, 0, 60 } })
		assert(math.abs(path.all - 700) < 0.01, "The length of the way")
		s = M.new(0, 0, 0, 0)
		local worst = 0
		for _ = 1, 3000 do
			local x, y = M.follow(path, s, c)
			M.step(s, 1 / 30, x, y, c, open)
			local _, off = M.along(path, s.x, s.z)
			worst = math.max(worst, off)
		end
		assert(M.along(path, s.x, s.z) > 680 and worst < 12, `It arrives, {worst} studs beside the way at most`)
	end)
	t.test("a tuned car is quicker, an untuned one is as it was", function()
		local c = { top = 60, pull = 20, long = 10, wide = 5 }
		assert(M.tuned(c, nil, nil) == c, "Nothing tuned changes nothing")
		local own = M.tuned(c, 1.5, 2)
		assert(own.top == 90 and own.pull == 40 and own.long == 10 and c.top == 60, "Wrong numbers, or the settings of all were changed")
	end)
end
