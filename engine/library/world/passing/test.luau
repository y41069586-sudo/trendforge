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
	t.test("mountains rise beside the way and never on a strip", function()
		local legs = { leg(0, { relief = "mountains" }) }
		local strips = { { name = "Home", kind = "runway", at = 0, length = 1400, width = 80 } }
		local top = 0
		for x = 0, 9000, 90 do
			for side = -900, 900, 60 do
				local h = M.high(legs, strips, 20000, x, side)
				top = math.max(top, h)
				if x <= 1400 and math.abs(side) <= 60 then
					t.expect(math.abs(h) < 0.01).toBe(true)
				elseif math.abs(side) <= 60 then
					t.expect(h < 45).toBe(true)
				end
			end
		end
		t.expect(top > 240).toBe(true)
	end)
	t.test("no hill comes up through the floors of the start", function()
		local legs = { leg(0, { relief = "mountains" }) }
		local place = M.place({ { 0, -350, 90 }, { 100, -110, 112 }, { -140, 0, 60 } })
		t.expect({ place.at, place.length, place.width }).toEqual({ -200, 412, 880 })
		local strips = { { name = "Goal", kind = "runway", at = 9000, length = 900, width = 60 } }
		local land = M.around(strips, place)
		t.expect(#land).toBe(2)
		t.expect(#strips).toBe(1)
		local bare = 0
		for x = -200, 210, 30 do
			for side = -440, 440, 40 do
				t.expect(math.abs(M.high(legs, land, 20000, x, side)) < 0.01).toBe(true)
				bare = math.max(bare, math.abs(M.high(legs, strips, 20000, x, side)))
			end
		end
		t.expect(bare > 1).toBe(true)
		t.expect((M.place({}))).toBeNil()
		t.expect(#M.around(strips, nil)).toBe(1)
	end)
	t.test("a strip in the middle of the sea lies on an island with a beach", function()
		local legs = { leg(0, { relief = "islands", ground = "2f7f94" }) }
		local strip = { name = "Gull Island", kind = "runway", at = 9000, length = 1800, width = 90 }
		local wet, sand = 0, 0
		for side = -1400, 1400, 50 do
			local h = M.high(legs, { strip }, 20000, 9800, side)
			if math.abs(side) <= 130 then
				t.expect(math.abs(h) < 0.01).toBe(true)
			end
			wet += if h < -1.4 then 1 else 0
			sand += if h > -1.4 then 1 else 0
		end
		t.expect(wet > 8 and sand > 12).toBe(true)
		local index = math.floor(9800 / M.long)
		local land = M.land({ legs = legs, strips = { strip }, distance = 20000, index = index, from = -1000, to = 1000 })
		local warm = 0
		for i = 1, #land.at, 3 do
			if math.abs(land.at[i]) < 120 then
				-- Beach or grass, never the blue of shallow water.
				warm += if land.color[i + 2] > land.color[i] + 0.05 then 1 else 0
			end
		end
		t.expect(warm).toBe(0)
	end)
	t.test("a boat looks for open water and stays away where there is none", function()
		local function coast(side: number): number
			return if side > 500 then -8 else 2
		end
		local at = M.afloat(coast, 80) :: number
		t.expect(at > 560 and at < 800).toBe(true)
		t.expect(M.afloat(coast, 700)).toBe(700)
		t.expect(M.afloat(coast, -80)).toBeNil()
	end)
	t.test("every land has a shape without cracks between two pieces", function()
		for name in M.reliefs do
			local legs = { leg(0, { relief = name }), leg(12, { relief = "islands", ground = "2f7f94" }) }
			local o = { legs = legs, strips = {}, distance = 20000, index = 2, from = -1000, to = 1000 }
			local a = M.land(o)
			o.index = 3
			local b = M.land(o)
			local n = #a.at / 3
			t.expect(#a.normal).toBe(#a.at)
			t.expect(#a.color).toBe(#a.at)
			t.expect(n < 1500).toBe(true)
			local cols = n / 21
			for c = 1, cols do
				t.expect(math.abs(a.at[(20 * cols + c) * 3 - 1] - b.at[c * 3 - 1]) < 0.001).toBe(true)
			end
			for _, f in a.faces do
				t.expect(f >= 1 and f <= n).toBe(true)
			end
			for _, v in a.color do
				t.expect(v >= -0.001 and v <= 1.001).toBe(true)
			end
		end
	end)
	t.test("a reef is bare rock with the sea close on both sides", function()
		local legs = { leg(0, { relief = "islands", material = "Water" }) }
		local reef = { name = "Rock", kind = "reef", at = 9000, length = 1600, width = 140 } :: any
		local meadow = table.clone(reef)
		meadow.kind = "field"
		for _, x in { 9200, 9800, 10400 } do
			t.expect(math.abs(M.high(legs, { reef }, 20000, x, 0)) < 0.01).toBe(true)
			for _, side in { -260, 260, 500 } do
				t.expect(M.high(legs, { reef }, 20000, x, side) < -4).toBe(true)
			end
		end
		t.expect(M.high(legs, { meadow }, 20000, 9800, 150) > -1).toBe(true)
	end)
	t.test("the layer of clouds follows the cover and closes over a storm", function()
		local function count(cover: number): number
			return #M.layer({ legs = { leg(0, { cover = cover }) }, distance = 20000, index = 4, from = -1000, to = 1000 }).faces
		end
		t.expect(count(0)).toBe(0)
		t.expect(count(0.75) > 0 and count(0.75) < count(1)).toBe(true)
		t.expect(M.inside(400, 400, 0.8) > 0.9).toBe(true)
		t.expect(M.inside(600, 400, 0.8)).toBe(0)
		t.expect(M.inside(400, 0, 0.8)).toBe(0)
	end)
	t.test("a cloud is closed, round above and flat below", function()
		local a = M.puff(3)
		local low, high = 0, 0
		for i = 2, #a.at, 3 do
			low, high = math.min(low, a.at[i]), math.max(high, a.at[i])
		end
		t.expect(high > 0.5 and low > -0.45).toBe(true)
		t.expect(#a.faces / 3 > 800).toBe(true)
	end)
	t.test("clouds of a storm are dark from every side", function()
		local function brightest(sheet: any): number
			local most = 0
			for _, c in sheet.color do
				most = math.max(most, c)
			end
			return most
		end
		local function of(storm: boolean): any
			return M.layer({ legs = { leg(0, { cover = 1, storm = storm }) }, distance = 20000, index = 4, from = -1000, to = 1000 })
		end
		t.expect(brightest(of(false)) > 0.95 and brightest(of(true)) < 0.6).toBe(true)
		t.expect(brightest(M.puff(3)) > 0.95 and brightest(M.puff(3, true)) < 0.6).toBe(true)
	end)
	t.test("the land falls away faster the higher one is", function()
		t.expect(M.tall(40)).toBe(40)
		t.expect(M.tall(60)).toBe(60)
		t.expect(M.tall(400) > 500).toBe(true)
		t.expect(M.tall(200) < M.tall(210)).toBe(true)
	end)
	t.test("a place on the way lies beside its strip on the side of the door, on level ground", function()
		local strip: any = { name = "Rock", kind = "field", at = 9000, length = 2000, width = 200, area = "Rock", hand = -1 }
		local one = M.stand(strip, 45)
		t.expect(one.middle).toBe(10000)
		t.expect(one.side).toBe(-115)
		-- Nothing of it reaches onto the lane.
		t.expect(math.abs(one.side) - 45 >= 70).toBe(true)
		local all = M.around({ strip }, nil, { Rock = one })
		t.expect(#all).toBe(2)
		local legs = { leg(0, { ground = "2f5552", material = "Water", relief = "islands" }) }
		t.expect(math.abs(M.high(legs, all, 20000, 10000, -150)) < 1).toBe(true)
	end)
end
