--!strict
local M = {}
-- What a station offers: "train", "buy" or "locked".
function M.offer(tier: number, station: number): string
	return if station <= tier then "train" elseif station == tier + 1 then "buy" else "locked"
end
function M.reps(from: number, to: number, gain: number): number
	return math.max(0, math.ceil((to - from) / gain))
end
return M
