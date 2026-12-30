--!strict
local M = require("./shared")

return function(t: any)
	t.test("an octave doubles the speed and every cue stays in range", function()
		t.expect(M.speed(12)).toBe(2)
		for _, cue in M.cues do
			for _, n in cue.notes do
				t.expect(M.speed(n[1] + 19) < 20 and M.speed(n[1]) > 0.2).toBe(true)
			end
		end
	end)
	t.test("every voice says everything a shop needs, and hovering never drowns it", function()
		for name, voice in M.voices do
			for _, kind in { "press", "open", "back", "buy", "deny" } do
				assert(voice[kind] and M.spare[kind], name .. " has no " .. kind)
			end
			for _, say in voice do
				t.expect(say.id > 0 and say.volume <= 0.8 and say.speed > 0.5 and say.speed < 1.6).toBe(true)
			end
			t.expect(not voice.hover or voice.hover.volume < voice.press.volume / 2).toBe(true)
		end
	end)
	t.test("a streak climbs and stops at the top", function()
		t.expect(M.climb(1)).toBe(0)
		t.expect(M.climb(3)).toBe(4)
		t.expect(M.climb(50)).toBe(19)
	end)
	t.test("more action means more notes, and the tune is repeatable", function()
		for name in M.moods do
			local quiet, loud = 0, 0
			for bar = 0, 7 do
				quiet += #M.bar(name, bar, 0)
				loud += #M.bar(name, bar, 1)
				t.expect(#M.bar(name, bar, 0.5)).toBe(#M.bar(name, bar, 0.5))
			end
			t.expect(loud > quiet * 1.5).toBe(true)
		end
	end)
	t.test("strong beats of the melody fit the chord", function()
		for name, mood in M.moods do
			for bar = 0, 7 do
				local chord = mood.chords[bar % #mood.chords + 1]
				for _, n in M.bar(name, bar, 0.7) do
					if n.beat % 2 == 0 then
						local found = false
						for _, c in chord do
							found = found or (n.semitone - mood.root - c) % 12 == 0
						end
						t.expect(found).toBe(true)
					end
				end
			end
		end
	end)
	t.test("heat rises with events, stays bounded and calms down", function()
		local h = 0
		for _ = 1, 40 do
			h = M.warm(h, 0.7)
		end
		t.expect(h).toBe(1)
		t.expect(M.cool(0.5, 60, 0)).toBe(0)
		t.expect(M.cool(0.5, 60, 0.4)).toBe(0.4)
	end)
	t.test("the strongest effect of a rule picks the reaction", function()
		local function rule(...)
			return { effects = { ... } }
		end
		t.expect(M.cueFor(rule({ act = "add", what = "Coins", value = 5 }, { act = "open" }))).toBe("open")
		t.expect(M.cueFor(rule({ act = "add", what = "Coins", value = 5 }))).toBe("coins")
		t.expect(M.cueFor(rule({ act = "add", what = "Coins", value = -5 }))).toBe("fall")
		t.expect(M.isShared(rule({ act = "open" }))).toBe(true)
		t.expect(M.label(rule({ act = "add", value = 3 }))).toBe("+3")
	end)
	t.test("words over the world are bright and a warning stays until it is read", function()
		local function light(r: number, g: number, b: number): number
			return 0.3 * r + 0.59 * g + 0.11 * b
		end
		t.expect(light(M.bright(0.4, 0.05, 0.05)) > 0.61).toBe(true)
		local r, g = M.bright(0.4, 0.05, 0.05)
		t.expect(r > g).toBe(true)
		t.expect(select(2, M.bright(1, 0.9, 0.3))).toBe(0.9)
		t.expect(M.cues.alert.warns).toBe(true)
		t.expect(M.cues.coins.warns).toBe(nil)
		t.expect(M.reads("It is rising! Stir it") > 3).toBe(true)
		t.expect(M.reads("Hide!")).toBe(2.5)
	end)
	t.test("floods are cut", function()
		local gate, n = M.limit(12), 0
		for _ = 1, 100 do
			if gate(1) then
				n += 1
			end
		end
		t.expect(n).toBe(12)
		t.expect(gate(1.1)).toBe(true)
	end)
	t.test("words that stand on a board already are not said again", function()
		t.expect(M.same("He heard that. Hide!", nil, "He heard that. Hide!", "Into the car")).toBe(true)
		t.expect(M.same("He heard that - hide", "", "He heard that. Hide!")).toBe(true)
		t.expect(M.same("+5", nil, nil, "Into the car")).toBe(false)
	end)
end
