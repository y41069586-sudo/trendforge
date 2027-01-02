--!strict
-- A show of short games: vote, get ready, play, see who won, vote again. Who is
-- in, who is out and who won, without Roblox, so it can be played in a test.
local M = {}
export type Game = { key: string, win: string, seconds: number, least: number }
export type Rules = { games: { Game }, minimum: number, vote: number, ready: number, results: number, choices: number }
export type Show = {
	phase: string,
	left: number,
	round: number,
	choices: { number },
	votes: { [any]: number },
	game: number,
	roles: { [any]: string },
	began: number,
	scores: { [any]: number },
	done: { any },
	fell: { any },
	fellAt: number,
	clock: number,
	played: { number },
	winners: { any },
}
function M.new(): Show
	return {
		phase = "Waiting",
		left = 0,
		round = 0,
		choices = {},
		votes = {},
		game = 0,
		roles = {},
		began = 0,
		scores = {},
		done = {},
		fell = {},
		fellAt = -1,
		clock = 0,
		played = {},
		winners = {},
	}
end
--- What one can vote for: nothing of the last rounds while there is something
--- else, and only what works with so many players.
function M.draw(s: Show, rules: Rules, present: number, roll: () -> number): { number }
	local fresh, rest = {}, {}
	for i, game in rules.games do
		if game.least <= present then
			local ago = table.find(s.played, i)
			if ago and ago <= math.max(1, #rules.games - rules.choices) then
				table.insert(rest, { i = i, ago = ago })
			else
				table.insert(fresh, i)
			end
		end
	end
	for i = #fresh, 2, -1 do
		local k = 1 + math.floor(roll() * i)
		fresh[i], fresh[k] = fresh[k], fresh[i]
	end
	table.sort(rest, function(a: { i: number, ago: number }, b: { i: number, ago: number })
		return a.ago > b.ago
	end)
	for _, row in rest do
		table.insert(fresh, row.i)
	end
	local out = {}
	for i = 1, math.min(rules.choices, #fresh) do
		out[i] = fresh[i]
	end
	return out
end
function M.vote(s: Show, who: any, choice: number): boolean
	if s.phase ~= "Voting" or not s.choices[choice] or s.votes[who] == choice then
		return false
	end
	s.votes[who] = choice
	return true
end
function M.counted(s: Show): { number }
	local out = {}
	for i in s.choices do
		out[i] = 0
	end
	for _, choice in s.votes do
		out[choice] += 1
	end
	return out
end
local function chosen(s: Show, roll: () -> number): number
	local most, best = -1, {}
	for i, n in M.counted(s) do
		if n > most then
			most, best = n, { i }
		elseif n == most then
			table.insert(best, i)
		end
	end
	-- Equal votes, or none at all: luck decides, not the order on the screen.
	return s.choices[best[1 + math.floor(roll() * #best)]]
end
function M.playing(s: Show): { any }
	local out = {}
	for who, role in s.roles do
		if role == "in" then
			table.insert(out, who)
		end
	end
	return out
end
function M.out(s: Show, who: any): boolean
	if s.phase ~= "Playing" or s.roles[who] ~= "in" then
		return false
	end
	s.roles[who] = "out"
	-- Who goes in the same moment goes together.
	if s.fellAt ~= s.clock then
		s.fell, s.fellAt = {}, s.clock
	end
	table.insert(s.fell, who)
	return true
end
function M.score(s: Show, who: any, n: number): boolean
	if s.phase ~= "Playing" or s.roles[who] ~= "in" or n ~= n then
		return false
	end
	s.scores[who] = (s.scores[who] or 0) + n
	return true
end
function M.finish(s: Show, who: any): boolean
	if s.phase ~= "Playing" or s.roles[who] ~= "in" then
		return false
	end
	s.roles[who] = "done"
	table.insert(s.done, who)
	return true
end
function M.leave(s: Show, who: any)
	s.roles[who], s.votes[who], s.scores[who] = nil, nil, nil
	for _, list in { s.done, s.fell, s.winners } do
		local at = table.find(list, who)
		if at then
			table.remove(list, at)
		end
	end
end
-- Who has won, or nil while it goes on.
local function decided(s: Show, game: Game, up: boolean): { any }?
	local left = M.playing(s)
	if game.win == "last" then
		-- With friends the last one wins. Alone one plays against the clock.
		if #left == 0 then
			return if s.began > 1 then table.clone(s.fell) else {}
		end
		return if (s.began > 1 and #left == 1) or up then left else nil
	elseif game.win == "survive" then
		return if up or #left == 0 then left else nil
	elseif game.win == "first" then
		if #s.done > 0 then
			return { s.done[1] }
		end
		return if up or #left == 0 then {} else nil
	elseif game.win == "goal" then
		-- Everybody who gets there wins.
		return if up or #left == 0 then table.clone(s.done) else nil
	end
	if not up and #left > 0 then
		return nil
	end
	local best, list = 0, {}
	for who, n in s.scores do
		if n > best then
			best, list = n, { who }
		elseif n == best and n > 0 then
			table.insert(list, who)
		end
	end
	return list
end
local function go(s: Show, phase: string, seconds: number): string
	s.phase, s.left = phase, seconds
	return phase
end
--- Ends the round now, with these winners. For goals only the game knows.
function M.stop(s: Show, rules: Rules, winners: { any }): boolean
	if s.phase ~= "Playing" then
		return false
	end
	s.winners = winners
	go(s, "Results", rules.results)
	return true
end
--- Goes on by dt. present are the ones who could play now. Returns the phase that
--- began, or nil.
function M.step(s: Show, rules: Rules, dt: number, present: { any }, roll: () -> number): string?
	s.clock += 1
	s.left = math.max(0, s.left - dt)
	if s.phase == "Waiting" then
		if #present < rules.minimum then
			return nil
		end
		s.choices, s.votes = M.draw(s, rules, #present, roll), {}
		if #s.choices == 0 then
			return nil
		end
		-- With one game there is nothing to vote about.
		if #s.choices == 1 then
			s.game = s.choices[1]
			return go(s, "Ready", rules.ready)
		end
		return go(s, "Voting", rules.vote)
	elseif s.phase == "Voting" then
		if #present < rules.minimum then
			return go(s, "Waiting", 0)
		end
		local voted = 0
		for _ in s.votes do
			voted += 1
		end
		if voted >= #present then
			s.left = math.min(s.left, 2)
		end
		if s.left > 0 then
			return nil
		end
		s.game = chosen(s, roll)
		return go(s, "Ready", rules.ready)
	elseif s.phase == "Ready" then
		if s.left > 0 then
			return nil
		end
		if #present < math.max(rules.minimum, rules.games[s.game].least) then
			return go(s, "Waiting", 0)
		end
		s.round += 1
		s.roles, s.scores, s.done, s.fell, s.winners = {}, {}, {}, {}, {}
		for _, who in present do
			s.roles[who] = "in"
		end
		s.began = #present
		local old = table.find(s.played, s.game)
		if old then
			table.remove(s.played, old)
		end
		table.insert(s.played, 1, s.game)
		return go(s, "Playing", rules.games[s.game].seconds)
	elseif s.phase == "Playing" then
		local won = decided(s, rules.games[s.game], s.left <= 0)
		if not won then
			return nil
		end
		s.winners = won
		return go(s, "Results", rules.results)
	elseif s.left <= 0 then
		s.roles = {}
		return go(s, "Waiting", 0)
	end
	return nil
end
return M
