--!strict
local M = require("./shared") :: any
return function(t: any)
	local ring = { Vector3.new(0, 0, 0), Vector3.new(60, 20, 0), Vector3.new(60, 2, 60), Vector3.new(0, 5, 60) }
	t.test("it goes through every point, smoothly and closed", function()
		local track, marks = M.track(ring, true)
		for i, p in ring do
			assert((M.on(track, marks[i]) - p).Magnitude < 0.01, "It misses a point")
		end
		assert((M.on(track, 0) - M.on(track, track.all)).Magnitude < 0.01 and marks[5] == track.all, "It is not closed")
		local last = select(2, M.on(track, 0))
		for way = 0, track.all, 1 do
			local _, look = M.on(track, way)
			assert(look:Dot(last) > 0.9, `A kink at {way}`)
			last = look
		end
	end)
	t.test("a coaster is slow on top, fast below and always gets round", function()
		local track = M.track(ring, true)
		local c = { least = 8, most = 110, speed = 20 }
		local way, v, low, high, seconds = 0, 20, math.huge, 0, 0
		while way < track.all and seconds < 300 do
			local _, look = M.on(track, way)
			v = M.speed("coaster", c, v, look.Y, 999, 1 / 60)
			low, high = math.min(low, v), math.max(high, v)
			way += v / 60
			seconds += 1 / 60
		end
		assert(seconds < 60 and low <= 12 and high > 25, `{seconds} seconds, from {low} to {high}`)
	end)
	t.test("a train stands at its stop and not behind it", function()
		local c = { speed = 40 }
		local way, v = 0, 0
		for _ = 1, 3000 do
			v = M.speed("train", c, v, 0, 200 - way, 1 / 60)
			if v / 60 >= 200 - way then
				break
			end
			way += v / 60
		end
		assert(way > 198 and v < 9, `It comes to {way} with {v}`)
	end)
	t.test("the next stop, round and to and fro", function()
		local i, far = M.stop({ 0, 50 }, 100, true, 50, 1)
		assert(i == 1 and far == 50, "Round")
		i, far = M.stop({ 0, 100 }, 100, false, 100, -1)
		assert(i == 1 and far == 100, "Back")
		assert(M.stop({ 0, 100 }, 100, false, 100, 1) == nil, "Nothing behind the end")
		i, far = M.stop({ 0 }, 100, true, 0, 1)
		assert(i == 1 and far == 100, "One stop is reached again after the whole way")
	end)
end
