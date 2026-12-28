--!strict
local M = {}
function M.enter(s: any, p: any, spot: any): boolean
	if s[p] or s[spot] then
		return false
	end
	s[p] = spot
	s[spot] = p
	return true
end
function M.leave(s: any, p: any)
	local spot = s[p]
	if spot then
		s[spot] = nil
		s[p] = nil
	end
	return spot
end
-- What somebody does in there: hold their breath while it stands before the gap.
export type Lungs = { air: number, gasp: number, heard: number, times: number }
M.close, M.warned, M.clear = 12, 24, 46
function M.lungs(): Lungs
	return { air = 1, gasp = 0, heard = 0, times = 0 }
end
-- Six seconds on one breath, then one has to gasp. Whoever breathes long enough
-- right in front of it is heard: the first time it only turns its head.
function M.breathe(l: Lungs, dt: number, holding: boolean, far: number): string?
	local still = holding and l.gasp <= 0
	local out: string? = nil
	if still then
		l.air = math.max(0, l.air - dt / 6)
		if l.air <= 0 then
			l.gasp, out = 1.4, "gasp"
		end
	else
		l.air = math.min(1, l.air + dt / 2.4)
		l.gasp = math.max(0, l.gasp - dt)
	end
	if far < M.close and not still then
		l.heard += dt
		if l.heard > 2.6 then
			l.heard = 0
			l.times += 1
			return if l.times > 1 then "found" else "heard"
		end
	else
		l.heard = math.max(0, l.heard - dt * 0.6)
	end
	return out
end
return M
