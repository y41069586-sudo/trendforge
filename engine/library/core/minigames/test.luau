--!strict
local M = require("./shared")
local function rules(more: { [string]: any }?): any
	local r: any = {
		minimum = 1,
		vote = 10,
		ready = 3,
		results = 5,
		choices = 3,
		games = {
			{ key = "last", win = "last", seconds = 60, least = 1 },
			{ key = "points", win = "points", seconds = 30, least = 1 },
			{ key = "race", win = "first", seconds = 40, least = 1 },
			{ key = "storm", win = "survive", seconds = 20, least = 1 },
			{ key = "goal", win = "goal", seconds = 20, least = 1 },
		},
	}
	for k, v in more or {} :: any do
		r[k] = v
	end
	return r
end
local function low(): number
	return 0
end
local function dice(): () -> number
	local n = 3
	return function()
		n = (n * 75 + 74) % 65537
		return n / 65537
	end
end
-- Straight into the game with this number.
local function playing(r: any, game: number, who: { any }): any
	local s = M.new()
	M.step(s, r, 0, who, low)
	s.choices = { game, game }
	M.step(s, r, 99, who, low)
	M.step(s, r, 99, who, low)
	assert(s.phase == "Playing" and s.game == game, "The round did not begin")
	return s
end
return function(t: any)
	t.test("vote, get ready, play, result, and again", function()
		local r, s = rules(), M.new()
		local who = { "a", "b", "c" }
		t.expect(M.step(s, r, 0, who, low)).toBe("Voting")
		t.expect(#s.choices).toBe(3)
		M.vote(s, "a", 2)
		M.vote(s, "b", 2)
		t.expect(M.vote(s, "a", 2)).toBe(false)
		M.vote(s, "a", 3)
		M.vote(s, "a", 2)
		t.expect(M.counted(s)).toEqual({ 0, 2, 0 })
		-- When everybody has voted nobody waits for the clock.
		M.vote(s, "c", 1)
		t.expect(M.step(s, r, 0.1, who, low)).toBeNil()
		local wanted = s.choices[2]
		t.expect(M.step(s, r, 2, who, low)).toBe("Ready")
		t.expect(s.game).toBe(wanted)
		t.expect(M.step(s, r, 3, who, low)).toBe("Playing")
		t.expect(#M.playing(s)).toBe(3)
		s.left = 0
		t.expect(M.step(s, r, 0, who, low)).toBe("Results")
		t.expect(M.step(s, r, 5, who, low)).toBe("Waiting")
		t.expect(M.step(s, r, 0, who, low)).toBe("Voting")
		t.expect(table.find(s.choices, wanted)).toBeNil()
	end)
	t.test("the last one wins, and two who fall together win together", function()
		local r = rules()
		local s = playing(r, 1, { "a", "b", "c" })
		M.out(s, "b")
		t.expect(M.step(s, r, 1, { "a", "b", "c" }, low)).toBeNil()
		t.expect(M.out(s, "b")).toBe(false)
		M.out(s, "a")
		t.expect(M.step(s, r, 1, { "a", "b", "c" }, low)).toBe("Results")
		t.expect(s.winners).toEqual({ "c" })
		s = playing(r, 1, { "a", "b", "c" })
		M.out(s, "b")
		M.step(s, r, 1, {}, low)
		M.out(s, "a")
		M.out(s, "c")
		M.step(s, r, 1, {}, low)
		t.expect(s.winners).toEqual({ "a", "c" })
	end)
	t.test("alone one plays against the clock and can lose", function()
		local r = rules()
		local s = playing(r, 1, { "a" })
		t.expect(M.step(s, r, 1, { "a" }, low)).toBeNil()
		M.out(s, "a")
		t.expect(M.step(s, r, 1, { "a" }, low)).toBe("Results")
		t.expect(#s.winners).toBe(0)
		s = playing(r, 1, { "a" })
		t.expect(M.step(s, r, 60, { "a" }, low)).toBe("Results")
		t.expect(s.winners).toEqual({ "a" })
	end)
	t.test("points, races and storms end the way they should", function()
		local r = rules()
		local who = { "a", "b", "c" }
		local s = playing(r, 2, who)
		M.score(s, "a", 2)
		M.score(s, "b", 3)
		M.score(s, "c", 3)
		t.expect(M.step(s, r, 1, who, low)).toBeNil()
		M.step(s, r, 30, who, low)
		table.sort(s.winners)
		t.expect(s.winners).toEqual({ "b", "c" })
		s = playing(r, 2, who)
		M.step(s, r, 30, who, low)
		t.expect(#s.winners).toBe(0)
		s = playing(r, 3, who)
		M.finish(s, "b")
		t.expect(M.step(s, r, 1, who, low)).toBe("Results")
		t.expect(s.winners).toEqual({ "b" })
		s = playing(r, 4, who)
		M.out(s, "a")
		t.expect(M.step(s, r, 1, who, low)).toBeNil()
		M.step(s, r, 20, who, low)
		t.expect(#s.winners).toBe(2)
		s = playing(r, 5, who)
		M.finish(s, "a")
		M.out(s, "b")
		t.expect(M.step(s, r, 1, who, low)).toBeNil()
		M.finish(s, "c")
		t.expect(M.step(s, r, 1, who, low)).toBe("Results")
		t.expect(s.winners).toEqual({ "a", "c" })
	end)
	t.test("who comes late watches, who leaves wins nothing and holds nobody up", function()
		local r = rules()
		local s = playing(r, 1, { "a", "b" })
		M.step(s, r, 1, { "a", "b", "late" }, low)
		t.expect(s.roles.late).toBeNil()
		t.expect(M.score(s, "late", 5)).toBe(false)
		M.leave(s, "a")
		t.expect(M.step(s, r, 1, { "b", "late" }, low)).toBe("Results")
		t.expect(s.winners).toEqual({ "b" })
		M.leave(s, "b")
		t.expect(#s.winners).toBe(0)
		M.step(s, r, 5, { "late" }, low)
		t.expect(M.step(s, r, 0, { "late" }, low)).toBe("Voting")
		-- Everybody gone in the middle of a vote: it waits, it does not play alone.
		M.step(s, r, 1, {}, low)
		t.expect(s.phase).toBe("Waiting")
	end)
	t.test("nothing of the last round comes back while there is something else", function()
		local r, s, roll = rules(), M.new(), dice()
		local who = { "a", "b" }
		local last, seen = 0, {}
		for _ = 1, 200 do
			repeat
				local phase = M.step(s, r, 100, who, roll)
			until phase == "Playing"
			t.expect(s.game ~= last).toBe(true)
			last = s.game
			seen[last] = (seen[last] or 0) + 1
		end
		for i = 1, 5 do
			t.expect(seen[i] >= 20).toBe(true)
		end
	end)
	t.test("games for more players are not offered to one", function()
		local r = rules()
		for i = 2, 5 do
			r.games[i].least = 2
		end
		local s = M.new()
		t.expect(M.step(s, r, 0, { "a" }, low)).toBe("Ready")
		t.expect(s.game).toBe(1)
		r.games[1].least = 2
		s = M.new()
		t.expect(M.step(s, r, 0, { "a" }, low)).toBeNil()
	end)
end
