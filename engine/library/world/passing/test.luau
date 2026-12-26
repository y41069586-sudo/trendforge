--!strict
local M = require("./shared")

return function(t: any)
	local function leg(from: number, more: any?): any
		local l = { from = from, ground = "caa869", material = "Sand", sky = "9fd3ee", haze = 0.2, clock = 14, models = { "Rock", "Cactus" }, each = 8, clouds = 4, storm = false }
		for k, v in more or {} do
			(l :: any)[k] = v
		end
		return l
	end
	t.test("the land changes along the way", function()
		local legs = { leg(0), leg(30), leg(70) }
		t.expect(M.leg(legs, 0)).toBe(1)
		t.expect(M.leg(legs, 29.9)).toBe(1)
		t.expect(M.leg(legs, 30)).toBe(2)
		t.expect(M.leg(legs, 100)).toBe(3)
	end)
	t.test("there is always land ahead and a little behind", function()
		local a, b = M.near(1500, 6)
		t.expect(a).toBe(1)
		t.expect(b).toBe(6)
	end)
	t.test("everybody sees the same things and nothing stands on a strip", function()
		local strips = { { name = "Home", kind = "runway", at = 0, length = 1400, width = 80 } }
		local a, b = M.things(1, leg(0), strips), M.things(1, leg(0), strips)
		t.expect(a).toEqual(b)
		t.expect(#a).toBe(8)
		for _, thing in a do
			t.expect(math.abs(thing.side) > 66).toBe(true)
			t.expect(thing.x >= 700 and thing.x <= 1400).toBe(true)
		end
		t.expect(a[1].side == M.things(2, leg(0), strips)[1].side).toBe(false)
	end)
	t.test("without models the land stays empty", function()
		t.expect(#M.things(1, leg(0, { models = {} }), {})).toBe(0)
		t.expect(#M.clouds(3, leg(0))).toBe(4)
	end)
	t.test("a strip is cut into the pieces of the way", function()
		local s = { name = "Goal", kind = "runway", at = 1000, length = 900, width = 60 }
		t.expect({ M.part(s, 1) }).toEqual({ 1000, 1400 })
		t.expect({ M.part(s, 2) }).toEqual({ 1400, 1900 })
		t.expect((M.part(s, 3))).toBeNil()
	end)
end
