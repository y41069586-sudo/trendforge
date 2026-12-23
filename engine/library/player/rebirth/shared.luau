--!strict
local M = {}
function M.need(count: number, need: number, growth: number): number
	return math.min(1e15, math.floor(need * growth ^ count))
end
function M.factor(count: number, bonus: number): number
	return 1 + bonus * count
end
-- Changes the saved data only when the strength is there.
function M.rebirth(d: any, start: number, cfg: any, resets: { (any) -> () }): boolean
	local count = d.rebirths or 0
	if (d.power or start) < M.need(count, cfg.need, cfg.growth) then
		return false
	end
	d.rebirths = count + 1
	d.power = start
	for _, reset in resets do
		reset(d)
	end
	return true
end
return M
