--!strict
local M = require("./shared") :: any
return function(t: any)
	local function song(more: any): any
		local one = { bpm = 120, steps = 2, lanes = 4, notes = "", seconds = 20, hard = 0.5, seed = 3 }
		for k, v in more do
			one[k] = v
		end
		return one
	end
	t.test("written songs are read step by step", function()
		local notes, long = M.chart(song({ notes = "1. 2a 9" }))
		assert(#notes == 4, `{#notes} notes`)
		assert(notes[1].at == 0 and notes[2].at == 0.5 and notes[3].at == 0.75 and notes[4].lane == 2, "Wrong places")
		assert(math.abs(long - 1.85) < 1e-6, "Wrong length")
	end)
	t.test("a song writes itself, always the same and never too much at once", function()
		for seed = 1, 30 do
			for _, lanes in { 2, 4, 6 } do
				local a, long = M.chart(song({ seed = seed, lanes = lanes, hard = seed / 30 }))
				local b = M.chart(song({ seed = seed, lanes = lanes, hard = seed / 30 }))
				assert(#a == #b and #a >= 5 and #a < 90 and long < 21, `{#a} notes`)
				local last = -1
				for i, note in a do
					assert(note.lane == b[i].lane and note.lane >= 1 and note.lane <= lanes, "Another song, or a lane too many")
					assert(note.at >= last and note.at <= long, "Out of order")
					last = note.at
				end
			end
		end
		local easy, hard = M.chart(song({ hard = 0.1 })), M.chart(song({ hard = 0.9 }))
		assert(#hard > #easy * 1.3, "A hard one is not fuller")
	end)
	t.test("judged by how far off it was", function()
		local c = { perfect = 0.05, good = 0.1, late = 0.2, two = 0.5, three = 0.9 }
		assert(M.judge(0.04, c) == 1 and M.judge(-0.09, c) == 2 and M.judge(0.2, c) == 3 and M.judge(0.3, c) == nil, "Wrong judge")
		assert(M.stars(0.95, c) == 3 and M.stars(0.5, c) == 2 and M.stars(0.3, c) == 1 and M.stars(0, c) == 0, "Wrong stars")
	end)
	t.test("nobody has points for notes that have not come", function()
		local notes = { { at = 0 }, { at = 1 }, { at = 9 } }
		assert(M.most(notes, 1, 0.2) == 2 and M.most(notes, 20, 0.2) == 3 and M.most(notes, -2, 0.2) == 0, "Wrong most")
		assert(M.run(5, 5, 2) == 1 and M.run(5, 3, 2) == 0, "Wrong way")
	end)
end
