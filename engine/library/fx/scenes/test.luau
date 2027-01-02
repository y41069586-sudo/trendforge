--!strict
local M = require("./shared")
local function cue(more: any): any
	local c: any = { at = 0, long = 1, what = "act", who = "", act = "", to = { 0, 0, 0 }, size = 1, turn = 0, high = 0, count = 0, color = "ffffff", text = "" }
	for k, v in more do
		c[k] = v
	end
	return c
end
local function scene(cues: { any }): any
	return M.ready({ name = "Test", seconds = 4, cues = cues, cast = { { who = "it", model = "", at = { 0, 0, 0 }, turn = 0, scale = 1, hidden = false } } })
end
return function(t: any)
	t.test("somebody walks where a cue sends them and jumps in a bow", function()
		local s = scene({ cue({ at = 1, long = 2, what = "move", who = "it", to = { 10, 0, 0 }, high = 5 }) })
		t.expect(M.at(s, 0.5, 3).actors[1].at[1]).toBe(0)
		local half = M.at(s, 2, 3).actors[1]
		t.expect(half.at[1]).toBeCloseTo(5, 0.001)
		t.expect(half.at[2]).toBeCloseTo(5, 0.001)
		t.expect(half.going).toBeCloseTo(5, 0.001)
		local done = M.at(s, 3.5, 3).actors[1]
		t.expect(done.at[1]).toBeCloseTo(10, 0.001)
		t.expect(done.at[2]).toBeCloseTo(0, 0.001)
		t.expect(done.going).toBe(0)
	end)
	t.test("what rides keeps its nose on its way, uphill and downhill", function()
		local s = scene({
			cue({ at = 0, long = 1, what = "move", who = "it", act = "ride", to = { -10, 10, 0 } }),
			cue({ at = 1, long = 1, what = "move", who = "it", act = "ride", to = { -20, 0, 0 } }),
		})
		local up = M.at(s, 0.9, 3).actors[1]
		t.expect(up.turn).toBeCloseTo(90, 0.01)
		t.expect(up.tilt).toBeCloseTo(45, 0.01)
		t.expect(up.at[2]).toBeCloseTo(9, 0.01)
		t.expect(M.at(s, 1.9, 3).actors[1].tilt).toBeCloseTo(-45, 0.01)
	end)
	t.test("cues count in the order of time, however they are written", function()
		local s = scene({ cue({ at = 2, long = 0, what = "hide", who = "it" }), cue({ at = 1, long = 0, what = "show", who = "it" }) })
		t.expect(M.at(s, 1.5, 3).actors[1].shown).toBe(true)
		t.expect(M.at(s, 2.5, 3).actors[1].shown).toBe(false)
	end)
	t.test("every effect shows something, is limited and is over after its time", function()
		for name in M.effects :: any do
			local s = scene({ cue({ at = 0, long = 2, what = name, size = 8, color = "ff0000", count = 120 }) })
			local most = 0
			for i = 0, 40 do
				local bits = M.at(s, i * 0.05, 5).bits
				most = math.max(most, #bits)
				for _, b in bits do
					t.expect(b.size[1] > 0 and b.size[2] > 0 and b.size[3] > 0).toBe(true)
					t.expect(b.at[1] == b.at[1] and b.at[2] == b.at[2]).toBe(true)
					t.expect(b.clear >= 0 and b.clear < 1).toBe(true)
				end
			end
			t.expect(most > 0).toBe(true)
			t.expect(most <= M.most).toBe(true)
			t.expect(#M.at(s, 2.2, 5).bits).toBe(0)
		end
	end)
	t.test("the same moment always looks the same", function()
		local s = scene({ cue({ what = "sparks", size = 6 }), cue({ what = "paper", size = 6 }) })
		t.expect(M.at(s, 0.4, 4)).toEqual(M.at(s, 0.4, 4))
	end)
	t.test("stronger is more, larger and shakes harder", function()
		local s = scene({ cue({ what = "sparks", size = 6 }), cue({ what = "kick", size = 1 }) })
		local weak, strong = M.at(s, 0.3, 1), M.at(s, 0.3, 5)
		t.expect(#strong.bits > #weak.bits * 2).toBe(true)
		t.expect(strong.shake > weak.shake).toBe(true)
	end)
	t.test("the camera goes from one shot to the next and follows", function()
		local s = scene({
			cue({ at = 0, long = 0, what = "see", who = "it", size = 10 }),
			cue({ at = 1, long = 1, what = "see", who = "it", size = 20, high = 4 }),
			cue({ at = 2, long = 1, what = "move", who = "it", to = { 6, 0, 0 } }),
		})
		local a, b, c = M.at(s, 0.5, 3), M.at(s, 2, 3), M.at(s, 3.5, 3)
		t.expect((a.eye :: any)[3]).toBeCloseTo(-10, 0.001)
		t.expect((b.eye :: any)[3]).toBeCloseTo(-20, 0.001)
		t.expect((b.eye :: any)[2]).toBeCloseTo(4, 0.001)
		t.expect((c.look :: any)[1]).toBeCloseTo(6, 0.001)
		t.expect(a.share).toBe(1)
	end)
	t.test("a stage grows with who it is about", function()
		local s = scene({ cue({ what = "see", size = 10, long = 0 }), cue({ what = "glow", size = 4, to = { 0, 2, 0 } }) })
		local a, b = M.at(s, 0.6, 3), M.grow(M.at(s, 0.6, 3), 3)
		t.expect((b.eye :: any)[3]).toBeCloseTo((a.eye :: any)[3] * 3, 0.001)
		t.expect(b.bits[1].size[1]).toBeCloseTo(a.bits[1].size[1] * 3, 0.001)
		t.expect(b.actors[1].scale).toBe(3)
	end)
	t.test("a light shines on somebody, goes along and shows nothing itself", function()
		local s = scene({
			cue({ at = 1, long = 2, what = "light", who = "it", to = { 1, 9, -3 }, size = 0.4, color = "ffcc88" }),
			cue({ at = 0, long = 0, what = "move", who = "it", to = { 6, 0, 0 } }),
		})
		t.expect(M.at(s, 0.5, 3).lamp).toBeNil()
		local f = M.at(s, 2, 3)
		t.expect((f.lamp :: any).at[1]).toBeCloseTo(7, 0.001)
		t.expect((f.lamp :: any).power).toBeCloseTo(0.4, 0.001)
		t.expect(#f.bits).toBe(0)
		t.expect(M.at(s, 3.5, 3).lamp).toBeNil()
	end)
	t.test("words take what the event says", function()
		local s = scene({ cue({ what = "words", text = "{name} is here {odds}" }) })
		t.expect(M.at(s, 0.5, 3, { name = "Grumb" }).words[1].text).toBe("Grumb is here ")
	end)
	t.test("a sound is heard once", function()
		local s = scene({ cue({ at = 0, what = "sound", text = "slam" }), cue({ at = 1, what = "sound", text = "gate" }) })
		t.expect(#M.heard(s, -0.001, 0)).toBe(1)
		t.expect(#M.heard(s, 0, 0.99)).toBe(0)
		t.expect(M.heard(s, 0.99, 1.01)[1].text).toBe("gate")
	end)
	t.test("the most exact scene is taken and none if nobody wrote one", function()
		local list = { { name = "A", on = "boss", only = "" }, { name = "B", on = "boss", only = "Grumb" }, { name = "C", on = "call", only = "" } }
		t.expect(M.choose(list, "boss", "grumb").name).toBe("B")
		t.expect(M.choose(list, "boss", "Other").name).toBe("A")
		t.expect(M.choose(list, "C", "").name).toBe("C")
		t.expect(M.choose(list, "level", "")).toBeNil()
	end)
	t.test("a wall pulls the camera closer but never into what it looks at", function()
		t.expect(M.nearer(5)).toBe(0.92)
		-- What it looks at lies on the wall or right behind it: nowhere to stand in front.
		t.expect(M.nearer(0)).toBeNil()
		t.expect(M.nearer(0.4)).toBeNil()
	end)
	t.test("a scene through somebody's own eyes", function()
		local function own(more: any): any
			local c = { at = 0, long = 0, what = "eyes", who = "", act = "", to = { 0, 2, 0 }, size = 0, turn = 0, high = 0, count = 0, color = "ffffff", text = "" }
			for k, v in more do
				(c :: any)[k] = v
			end
			return c
		end
		local wake = M.ready({ name = "wake", seconds = 6, cast = {}, cues = {
			own({ what = "lids", size = 1 }),
			own({ high = 80, size = 30 }),
			own({ at = 1, long = 1, what = "lids", size = 0.5 }),
			own({ at = 2, long = 2, act = "even", to = { 0, 4, 0 }, turn = 90 }),
		} })
		local f = M.at(wake, 0.5, 3)
		assert(f.own and f.lids == 1 and f.lean == 30 and f.eye[2] == 2 and f.look[2] > 10, "Eyes shut, looking at the ceiling")
		f = M.at(wake, 1.9, 3)
		assert(f.lids > 0.45 and f.lids < 0.6, "Half open")
		f = M.at(wake, 5, 3)
		assert(math.abs(f.look[1] - 10) < 0.01 and f.eye[2] == 4 and f.lean == 0, "Up, looking to the right")
	end)
end
