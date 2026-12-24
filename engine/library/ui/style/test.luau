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
	t.test("outlines go with letters of another brightness", function()
		local dark, white = { 0.1, 0.13, 0.19 }, { 1, 1, 1 }
		t.expect(M.outlined(white, dark)).toBe(true)
		t.expect(M.outlined({ 1, 0.82, 0.13 }, dark)).toBe(true)
		t.expect(M.outlined(dark, dark)).toBe(false)
		-- The violet grey of small print on dark violet was a blot in a real picture.
		t.expect(M.outlined({ 0.42, 0.37, 0.53 }, { 0.17, 0.14, 0.25 })).toBe(false)
	end)
	t.test("a pressed button sinks but keeps its edge", function()
		t.expect(M.press(5)).toBe(4)
		t.expect(M.press(0)).toBe(0)
	end)
	t.test("every pattern stays on its surface", function()
		for _, kind in { "studs", "dots", "stripes", "grid", "planks" } do
			local bumps = M.relief(kind, 400, 200, 40)
			t.expect(#bumps > 2 and #bumps < 200).toBe(true)
			for _, b in bumps do
				t.expect(b[3] > 0 and b[4] > 0).toBe(true)
				-- Stripes start and end outside, the frame cuts them.
				local over = if kind == "stripes" then b[4] else 0
				t.expect(b[1] > -over and b[1] < 400 + over and b[2] > 0 and b[2] < 200).toBe(true)
			end
		end
		t.expect(#M.relief("none", 400, 200, 40)).toBe(0)
	end)
end
