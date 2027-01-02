--!strict
local M = {}
--- What the n-th one costs.
function M.price(price: number, growth: number, have: number): number
	return math.floor(price * growth ^ have + 0.5)
end
--- What it costs to come from a level to the next.
function M.train(cfg: any, level: number): number
	return math.floor(cfg.train * cfg.harder ^ (level - 1) + 0.5)
end
--- How many times the prizes of a round at a level.
function M.more(cfg: any, level: number): number
	return 1 + cfg.more * (level - 1)
end
function M.quick(cfg: any, level: number): number
	return 1 + cfg.faster * (level - 1)
end
--- Seconds of one round: the ways between its places and the work there.
function M.round(points: { Vector3 }, seconds: { number }, speed: number): number
	local all = 0
	for i, at in points do
		local next = points[i % #points + 1]
		all += ((next - at) * Vector3.new(1, 0, 1)).Magnitude / speed + seconds[i]
	end
	return math.max(1, all)
end
--- Whole rounds while somebody was away, and what of them counts.
function M.away(cfg: any, gone: number, round: number): number
	return math.floor(math.clamp(gone, 0, cfg.away * 3600) / round * cfg.share)
end
return M
