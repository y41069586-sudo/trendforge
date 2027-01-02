--!strict
local M = {}
--- What a tower does at a level. Level 1 is as bought.
function M.at(kind: any, level: number): any
	local out = { damage = kind.damage, range = kind.range, pace = kind.pace }
	for i = 1, math.min(level - 1, #kind.upgrades) do
		local up = kind.upgrades[i]
		out.damage *= up.damage
		out.range *= up.range
		out.pace /= up.speed
	end
	return out
end
--- What was paid until here, and the share that comes back.
function M.worth(kind: any, level: number, share: number): number
	local all = kind.price
	for i = 1, math.min(level - 1, #kind.upgrades) do
		all += kind.upgrades[i].price
	end
	return math.floor(all * share)
end
return M
