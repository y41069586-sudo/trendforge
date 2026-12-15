--!strict
local M = {}
function M.allowed(
	a: string?,
	b: string?,
	distance: number,
	dot: number,
	clear: boolean,
	nextTime: number,
	now: number,
	range: number
)
	return a ~= nil and b ~= nil and a ~= b and distance <= range and dot >= 0.65 and clear and now >= nextTime
end
-- Server-side target choice for a swing: candidates carry team, distance,
-- dot (facing) and clear (line of sight). Picks the nearest allowed one.
-- A player without an arena team still fights NPCs as team "players".
function M.pick(team: string?, candidates: { any }, range: number): number?
	local best, bestDistance = nil, math.huge
	for i, c in candidates do
		local mine = if c.npc then team or "players" else team
		if
			mine ~= nil
			and c.team ~= nil
			and mine ~= c.team
			and c.distance <= range
			and c.dot >= 0.65
			and c.clear
			and c.distance < bestDistance
		then
			best, bestDistance = i, c.distance
		end
	end
	return best
end
return M
