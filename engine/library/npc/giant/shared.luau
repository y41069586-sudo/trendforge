--!strict
-- Rules of being chased along a course of tiles.
local M = {}
-- Points are plain x, y, z, so these rules run anywhere.
export type Point = { number }
export type Trail = { points: { Point }, at: { number }, long: number }
local function far(a: Point, b: Point): number
	return math.sqrt((a[1] - b[1]) ^ 2 + (a[2] - b[2]) ^ 2 + (a[3] - b[3]) ^ 2)
end
function M.trail(points: { Point }): Trail
	local at, long = { 0 }, 0
	for i = 2, #points do
		long += far(points[i], points[i - 1])
		at[i] = long
	end
	return { points = points, at = at, long = long }
end
-- The tile somebody jumps from at a distance along the course, and how far the
-- jump to the next one is done. A fifth of the way it stands and draws breath.
function M.leap(trail: Trail, s: number): (number, number)
	local n = #trail.points
	for i = 2, n do
		if s <= trail.at[i] or i == n then
			local size = math.max(0.01, trail.at[i] - trail.at[i - 1])
			return i - 1, math.clamp(((s - trail.at[i - 1]) / size - 0.2) / 0.8, 0, 1)
		end
	end
	return 1, 0
end
-- How high above the straight line a jump is.
function M.arc(k: number, gap: number, size: number): number
	return 4 * k * (1 - k) * (1.5 + gap * 0.16 + size * 0.2)
end
-- How far along the course somebody is, never far from where they were before.
function M.reached(trail: Trail, at: Point, before: number, reach: number): number
	local best, least = before, math.huge
	for i = 2, #trail.points do
		if trail.at[i] < before - reach or trail.at[i - 1] > before + reach then
			continue
		end
		local a, b = trail.points[i - 1], trail.points[i]
		local size = math.max(0.01, far(a, b))
		local dot = 0
		for n = 1, 3 do
			dot += (at[n] - a[n]) * (b[n] - a[n])
		end
		local k = math.clamp(dot / (size * size), 0, 1)
		local gap = far({ a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k }, at)
		if gap < least then
			best, least = trail.at[i - 1] + size * k, gap
		end
	end
	return best
end
-- It keeps its own pace and is never further behind than `lead`, so it stays a
-- threat for quick players. Right behind somebody it slows down a little.
function M.follow(chaser: number, mine: number, dt: number, pace: number, lead: number): number
	local gap = mine - chaser
	local speed = pace * (if gap < 10 then 0.7 elseif gap > lead * 0.7 then 1.35 else 1)
	return math.min(mine, math.max(chaser + speed * dt, mine - lead))
end
-- Which of the cast comes after somebody with so many finishes.
function M.form(cast: { any }, finishes: number): number
	local best = 1
	for i, who in cast do
		if finishes >= who.finishes then
			best = i
		end
	end
	return best
end
-- Whoever keeps being caught gets more time, whoever gets away less again.
function M.ease(fails: number): number
	return math.max(0.6, 1 - 0.1 * fails)
end
-- How loud the heart beats: the seconds it still needs count, not the studs.
function M.dread(gap: number, pace: number): number
	return math.clamp(1 - gap / math.max(1, pace * 5), 0.15, 1)
end
return M
