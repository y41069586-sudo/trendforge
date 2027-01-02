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
-- Points along a way, `gap` apart and at most `most`, each with its direction.
function M.spread(points: { any }, gap: number, most: number): { { number } }
	local out: { { number } } = {}
	-- Not under the own feet.
	local rest = gap * 1.2
	for i = 2, #points do
		local a, b = points[i - 1], points[i]
		local x, y, z = b.X - a.X, b.Y - a.Y, b.Z - a.Z
		local long = math.sqrt(x * x + z * z)
		local at = rest
		while long > 0.01 and at <= long do
			if #out >= most then
				return out
			end
			local t = at / long
			table.insert(out, { a.X + x * t, a.Y + y * t, a.Z + z * t, x / long, z / long })
			at += gap
		end
		rest = at - long
	end
	return out
end
-- How close somebody stands to a thing they have found.
M.close = 18
-- How near to its spot the prompt of a thing hangs.
M.hand = 14
-- How often a line began until it is no news any more.
M.old = 4
-- Who is in danger, hidden, on a run or on their way through the air has no time for
-- what lies elsewhere. `sees` reads a player, `ride` the vehicle people live in.
function M.busy(sees: (string) -> any, ride: (string) -> any): boolean
	local under = sees("Aboard") == true and (ride("Flight") ~= "parked" or (ride("Progress") or 0) > 0)
	return sees("Danger") == true or sees("Hidden") == true or sees("RunStart") ~= nil or sees("Flying") == true or under
end
-- The next thing that calls: nobody knows it yet, its time has come, and the call
-- before is a while ago.
function M.due(calls: { any }, known: { [number]: boolean }, played: number, rest: number): number?
	if rest < 25 then
		return nil
	end
	local best: number? = nil
	for i, call in calls do
		if not known[i] and played >= call.after and (not best or call.after < calls[best].after) then
			best = i
		end
	end
	return best
end
-- One after the other lights up and fades again.
function M.fade(i: number, now: number): number
	local t = (now * 1.4 - i * 0.12) % 1.6
	return if t < 0.9 then 0.05 + 0.65 * t / 0.9 else 1
end
return M
