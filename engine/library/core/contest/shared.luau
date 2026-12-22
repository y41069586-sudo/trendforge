--!strict
local M = {}
export type Ring = { owner: number, by: number, progress: number }
export type Match = {
	phase: string,
	left: number,
	round: number,
	score: { number },
	rings: { Ring },
	winner: number,
}
local function empty(n: number): { Ring }
	local rings: { Ring } = {}
	for i = 1, n do
		rings[i] = { owner = 0, by = 0, progress = 0 }
	end
	return rings
end
function M.new(rings: number): Match
	return { phase = "Waiting", left = 0, round = 0, score = { 0, 0 }, rings = empty(rings), winner = 0 }
end
-- The smaller team gets the next player.
function M.team(one: number, two: number): number
	return if two < one then 2 else 1
end
-- One ring for a moment. Returns true when it just changed hands.
function M.hold(ring: Ring, one: number, two: number, dt: number, seconds: number): boolean
	local by = if one > 0 and two == 0 then 1 elseif two > 0 and one == 0 then 2 else 0
	if by == 0 or by == ring.owner then
		-- A contested ring keeps its progress, an empty or defended one loses it.
		if one == 0 or two == 0 then
			ring.progress = math.max(0, ring.progress - dt)
		end
		return false
	end
	if ring.by ~= by then
		ring.by, ring.progress = by, 0
	end
	ring.progress += dt
	if ring.progress < seconds then
		return false
	end
	ring.owner, ring.by, ring.progress = by, 0, 0
	return true
end
function M.leader(score: { number }): number
	return if score[1] > score[2] then 1 elseif score[2] > score[1] then 2 else 0
end
-- Advances the clock and the score. Returns the new phase when it changes.
function M.step(m: Match, dt: number, players: number, cfg: any): string?
	local before = m.phase
	if m.phase == "Waiting" then
		if players > 0 then
			m.phase, m.round = "Playing", m.round + 1
			m.left, m.score, m.rings, m.winner = cfg.seconds, { 0, 0 }, empty(#m.rings), 0
		end
	elseif m.phase == "Playing" then
		if players == 0 then
			m.phase, m.left = "Waiting", 0
			return m.phase
		end
		for _, ring in m.rings do
			if ring.owner > 0 then
				m.score[ring.owner] += dt
			end
		end
		m.left -= dt
		if m.left <= 0 or math.max(m.score[1], m.score[2]) >= cfg.goal then
			m.phase, m.left, m.winner = "Won", cfg.pause, M.leader(m.score)
		end
	else
		m.left -= dt
		if m.left <= 0 then
			m.phase, m.left = "Waiting", 0
		end
	end
	return if m.phase ~= before then m.phase else nil
end
-- What a player should do now, and the ring worth walking to.
function M.advice(m: Match, team: number, near: { number }): (string, string, number?)
	local best: number? = nil
	for _, i in near do
		if m.rings[i] and m.rings[i].owner ~= team then
			best = i
			break
		end
	end
	if m.phase ~= "Playing" then
		return "Next round soon", "Stay in the arena", near[1]
	elseif best then
		return "Capture a ring", "Stand in it alone until it takes your color", best
	end
	return "Hold your rings", "Every held ring scores each second", near[1]
end
return M
