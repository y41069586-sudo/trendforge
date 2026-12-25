--!strict
local M = {}
export type Rank = { level: number, name: string }
function M.need(level: number, cfg: any): number
	return math.ceil(cfg.first * cfg.growth ^ (level - 1))
end
-- Adds points and returns the new level, what is left of it and how many were gained.
function M.add(level: number, points: number, more: number, cfg: any): (number, number, number)
	local up = 0
	points += more
	-- A bound keeps a wrong number from holding up the server.
	while up < 1000 and points >= M.need(level + up, cfg) do
		points -= M.need(level + up, cfg)
		up += 1
	end
	return level + up, points, up
end
function M.rank(level: number, ranks: { Rank }): string
	local name = ""
	for _, r in ranks do
		if level >= r.level then
			name = r.name
		end
	end
	return name
end
-- What the levels from one to another pay together.
function M.pay(from: number, to: number, coins: number): number
	local sum = 0
	for level = from + 1, to do
		sum += coins * (level - 1)
	end
	return sum
end
return M
