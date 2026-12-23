--!strict
local M = require("./shared")

return function(t: any)
	t.test("quiet games give the view back, urgent things stay", function()
		t.expect(M.shown("quiet", 1)).toBe(1)
		t.expect(M.shown("quiet", 20)).toBe(0)
		t.expect(M.shown("quiet", 20, true)).toBe(1)
		t.expect(M.shown("loud", 500)).toBe(1)
		t.expect(M.shown("none", 0, true)).toBe(0)
	end)
	t.test("motion scales a swell", function()
		t.expect(M.swell(0, 1.2)).toBe(1)
		t.expect(M.swell(1, 1.2) > M.swell(0.5, 1.2)).toBe(true)
	end)
	t.test("letters take the readable side", function()
		t.expect(M.light(0, 0, 0)).toBe(true)
		t.expect(M.light(1, 1, 0.4)).toBe(false)
		t.expect(M.light(0.1, 0.2, 0.6)).toBe(true)
	end)
	t.test("cards next to each other get colours far apart", function()
		for start = 0, 0.95, 0.05 do
			for n = 1, 12 do
				local d = math.abs(M.hue(n, start) - M.hue(n + 1, start))
				t.expect(math.min(d, 1 - d) > 0.15).toBe(true)
			end
		end
	end)
	t.test("a pressed button sinks but keeps its edge", function()
		t.expect(M.press(5)).toBe(4)
		t.expect(M.press(0)).toBe(0)
	end)
end
