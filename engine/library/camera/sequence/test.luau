local Timeline = require("./shared")

return function(t)
	t.test("only a majority of remaining players may skip", function()
		local votes = { [12] = true, [22] = true, [33] = false, [44] = false }
		assert(not Timeline.majority(votes), "sequence contract")
		votes[44] = nil
		assert(Timeline.majority(votes), "sequence contract")
		assert(not Timeline.majority({}), "sequence contract")
	end)
	t.test("captions select local text and preserve speakers", function()
		local line = { speaker = "Sam", text = "Go", de = "Los" }
		assert(Timeline.caption(line, "de-de") == "Sam: Los", "sequence contract")
		assert(Timeline.caption(line, "fr-fr") == "Sam: Go", "sequence contract")
		assert(Timeline.caption({ text = "Go" }, "de-de") == "Go", "sequence contract")
	end)

	local tl = Timeline.new({
		{ duration = 2, easing = "linear" },
		{ duration = 3, easing = "inOutSine" },
	}, {
		{ at = 4, kind = "event", name = "Jumpscare" },
		{ at = 0, kind = "subtitle", text = "Hallo?" },
		{ at = 2.5, kind = "subtitle", text = "Wer ist da?" },
	})

	t.test("Länge ist die Summe der Einstellungen", function()
		t.expect(tl.length).toBe(5)
	end)

	t.test("Sample findet Einstellung und Fortschritt", function()
		local a = tl:Sample(1)
		t.expect(a.shot).toBe(1)
		t.expect(a.alpha).toBeCloseTo(0.5)
		local b = tl:Sample(3.5)
		t.expect(b.shot).toBe(2)
		t.expect(b.alpha).toBeCloseTo(0.5)
		t.expect(tl:Sample(-1).alpha).toBe(0)
		local done = tl:Sample(5)
		t.expect(done.done).toBe(true)
		t.expect(done.alpha).toBe(1)
	end)

	t.test("jeder Cue feuert genau einmal, auch bei großen Frames", function()
		local fired = {}
		local last = -1
		for _, now in { 0.016, 1.2, 2.5, 2.6, 4.9, 6 } do
			for _, cue in tl:CuesBetween(last, now) do
				table.insert(fired, cue.text or cue.name)
			end
			last = now
		end
		t.expect(fired).toEqual({ "Hallo?", "Wer ist da?", "Jumpscare" })
	end)

	t.test("alle Easings starten bei 0 und enden bei 1", function()
		for name in Timeline.Easings do
			t.expect(Timeline.ease(name, 0)).toBeCloseTo(0, 1e-3)
			t.expect(Timeline.ease(name, 1)).toBeCloseTo(1, 1e-3)
		end
	end)

	t.test("ungültige Timelines fallen sofort auf", function()
		t.expect(function()
			Timeline.new({})
		end).toThrow("mindestens")
		t.expect(function()
			Timeline.new({ { duration = 0 } })
		end).toThrow("duration")
		t.expect(function()
			Timeline.new({ { duration = 1, easing = "wobble" } })
		end).toThrow("Easing")
	end)
end
