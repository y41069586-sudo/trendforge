--!strict
local M = require("./shared")
local zones = { { name = "A", from = 0 }, { name = "B", from = 50 }, { name = "C", from = 300 }, { name = "D", from = 2000 } }
return function(t: any)
	t.test("the marker swings and only the end is perfect", function()
		t.expect(M.marker(0, 2)).toBe(0)
		t.expect(math.round(M.marker(1, 2) * 100)).toBe(100)
		t.expect(M.judge(M.marker(1, 2)).name).toBe("Perfect")
		t.expect(M.judge(0.9).name).toBe("Great")
		t.expect(M.judge(0.1).name).toBe("Weak")
	end)
	t.test("progress and metres are the same way back", function()
		for _, reach in { 60, 299, 1200, 3000 } do
			local back = M.metres(zones, M.progress(zones, reach))
			t.expect(math.abs(back / reach - 1) < 0.35).toBe(true)
			t.expect(M.zone(zones, reach)).toBe(math.floor(M.progress(zones, reach)) + 1)
		end
		t.expect(M.zone(zones, 1)).toBe(1)
		t.expect(M.zone(zones, 1e12)).toBe(4)
		t.expect(M.progress(zones, 1e12) < 4).toBe(true)
	end)
	t.test("the flight never runs backwards", function()
		local before = 0
		for i = 1, 100 do
			t.expect(M.ease(i / 100) > before).toBe(true)
			before = M.ease(i / 100)
		end
		t.expect(before).toBe(1)
	end)
	t.test("the goal follows the state", function()
		local s: any = { action = "Throw", noun = "ball", coins = 0, power = 20, factor = 1, word = "Power", nextZone = zones[2], short = tostring }
		local function kind(): string?
			local _, _, k = M.goal(s)
			return k
		end
		t.expect(kind()).toBe("launch")
		s.started = true
		t.expect(kind()).toBe("train")
		s.carrying = "Puff"
		t.expect(kind()).toBe("pen")
		s.carrying = nil
		s.power = 60
		t.expect(kind()).toBe("launch")
		s.tier, s.coins = { name = "Stone", price = 30, gain = 4 }, 30
		t.expect(kind()).toBe("station")
	end)
	t.test("distances stay readable", function()
		t.expect(M.distance(940)).toBe("940 m")
		t.expect(M.distance(25400)).toBe("25 km")
		t.expect(M.distance(4025400)).toBe("4,025 km")
	end)
end
