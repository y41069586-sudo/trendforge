--!strict
local M = {}
export type Track = { x: number, y: number, z: number, since: number, best: number, count: number }
-- Follows one goal. Coming closer counts as progress, so nobody who is on the
-- way gets help they do not need.
function M.follow(old: Track?, x: number, y: number, z: number, distance: number, now: number): Track
	if not old or math.abs(old.x - x) + math.abs(old.y - y) + math.abs(old.z - z) > 0.5 then
		return { x = x, y = y, z = z, since = now, best = distance, count = (if old then old.count else 0) + 1 }
	end
	if distance < old.best - 6 then
		old.best = distance
		old.since = now
	end
	return old
end
function M.shown(track: Track, distance: number, now: number, cfg: any): boolean
	if distance < 9 then
		return false
	end
	return (cfg.first and track.count == 1) or now - track.since >= cfg.delay
end
return M
