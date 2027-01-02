--!strict
local M = {}
-- What a station offers: "train", "buy" or "locked".
function M.offer(tier: number, station: number): string
	return if station <= tier then "train" elseif station == tier + 1 then "buy" else "locked"
end
function M.reps(from: number, to: number, gain: number): number
	return math.max(0, math.ceil((to - from) / gain))
end
-- Strength in levels: level 2 needs `first` points, every further one `growth`
-- times as many. Returns the level, the points inside it and what it needs.
function M.level(points: number, first: number, growth: number): (number, number, number)
	local level, need, left = 1, first, math.max(0, points)
	while left >= need and level < 10000 do
		left -= need
		level += 1
		need = math.ceil(first * growth ^ (level - 1))
	end
	return level, left, need
end
return M
