--!strict
local M = {}
--- What comes in a wave: after the last one of the plan it goes on, stronger each time.
function M.plan(waves: { any }, n: number, players: number, perPlayer: number, growth: number): ({ { kind: string, count: number, gap: number } }, number)
	local at = math.min(n, #waves)
	local over = n - at
	local more = 1 + (math.max(1, players) - 1) * perPlayer
	local out = {}
	for _, group in waves[at].groups do
		table.insert(out, { kind = group.kind, count = math.max(1, math.floor(group.count * more * (1 + over * 0.15) + 0.5)), gap = group.gap })
	end
	return out, growth ^ over
end
return M
