--!strict
local M = {}
--- The name of a row of wins, the highest one that was reached.
function M.name(names: { any }, streak: number): any
	local best = nil
	for _, one in names do
		if streak >= one.at and (not best or one.at > best.at) then
			best = one
		end
	end
	return best
end
--- What the end of somebody else's row is worth.
function M.bounty(streak: number, per: number, most: number): number
	return if streak < 3 then 0 else math.min(most, (streak - 2) * per)
end
return M
