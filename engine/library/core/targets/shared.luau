--!strict
-- Who may hurt whom, and who stands in the way of a shot.
local M = {}
--- Players fight by the rule of the game, everything else by its team.
function M.hostile(mode: string, a: { team: string?, player: boolean }, b: { team: string?, player: boolean }): boolean
	if a.player and b.player then
		if mode == "none" then
			return false
		end
		return mode == "all" or a.team == nil or a.team ~= b.team
	end
	return (a.team or "players") ~= (b.team or "players")
end
--- First of some balls that a line meets: how far along, and which.
function M.struck(from: Vector3, way: Vector3, range: number, balls: { any }): (number?, number?)
	local best: number?, which: number? = nil, nil
	for i, ball in balls do
		local to = ball.at - from
		local along = to:Dot(way)
		if along < -ball.r or along > range + ball.r then
			continue
		end
		local off = (to - way * along).Magnitude
		if off <= ball.r then
			local t = math.max(0, along - math.sqrt(math.max(0, ball.r * ball.r - off * off)))
			if t <= range and (not best or t < best) then
				best, which = t, i
			end
		end
	end
	return best, which
end
--- Full in the middle, a quarter at the edge.
function M.fade(amount: number, distance: number, radius: number): number
	return amount * (1 - 0.75 * math.clamp(distance / math.max(0.1, radius), 0, 1))
end
return M
