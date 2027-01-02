--!strict
-- Which phase it is, when it is announced and what the day does. Plain numbers.
local M = {}
export type Phase = { name: string, seconds: number }
export type At = { index: number, left: number, into: number, next: number }
-- `since` is how long the world has been running.
function M.at(since: number, phases: { any }): At
	local whole = 0
	for _, p in phases do
		whole += p.seconds
	end
	local t = math.max(0, since) % whole
	for i, p in phases do
		if t < p.seconds then
			return { index = i, left = p.seconds - t, into = t, next = i % #phases + 1 }
		end
		t -= p.seconds
	end
	return { index = 1, left = phases[1].seconds, into = 0, next = 2 }
end
-- Share of the new sky, soft at both ends.
function M.share(into: number, pass: number): number
	local s = math.clamp(into / math.max(0.01, pass), 0, 1)
	return s * s * (3 - 2 * s)
end
-- Never longer ahead than half of the phase it is said in.
function M.warns(left: number, seconds: number, warn: number): boolean
	return left <= math.min(warn, seconds / 2)
end
-- Health somebody loses who stands outside. The first seconds are free, so the
-- way to the next roof costs nothing.
M.grace = 6
function M.cost(outside: number, hurts: number, dt: number): number
	if hurts <= 0 or outside < M.grace then
		return 0
	end
	return hurts * dt
end
function M.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	return string.format("%d:%02d", s // 60, s % 60)
end
return M
