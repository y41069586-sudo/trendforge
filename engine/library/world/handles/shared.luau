--!strict
-- Which line comes next and how soon somebody may try again. Pure numbers.
local M = {}
M.pause = 0.6
M.most = 60
-- What one hears of a thing. Names of fx/feel, nothing of its own.
M.cue = { open = "gate", switch = "tick", ring = "alert", read = "tick", knock = "step", locked = "deny", sit = "step" }
function M.new(): any
	return { last = {}, turn = {} }
end
-- The next line for this player, nil when they are too fast.
function M.next(s: any, who: any, thing: any, count: number, now: number): number?
	s.last[who], s.turn[who] = s.last[who] or {}, s.turn[who] or {}
	if now - (s.last[who][thing] or -math.huge) < M.pause then
		return nil
	end
	s.last[who][thing] = now
	local n = (s.turn[who][thing] or 0) + 1
	s.turn[who][thing] = n
	-- The last line stays, a thing does not start its story anew.
	return if count == 0 then 0 else math.min(n, count)
end
function M.gone(s: any, who: any)
	s.last[who], s.turn[who] = nil, nil
end
-- Where people stand for a thing: before its front, on the ground.
function M.mark(low: number, high: number): number
	return math.clamp(low + 3, low + 0.5, math.max(low + 0.6, high))
end
return M
