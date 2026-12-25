--!strict
local M = {}
export type Badge = { key: string, name: string, about: string, stat: string, count: number, icon: string, badgeId: number }
-- Marks a badge as reached. False when it already was.
function M.award(d: any, key: string): boolean
	d.badges = d.badges or {}
	if d.badges[key] then
		return false
	end
	d.badges[key] = true
	return true
end
-- Badges a player has earned but does not have yet.
function M.due(d: any, badges: { Badge }, value: (string) -> number): { Badge }
	local out = {}
	for _, b in badges do
		if not (d.badges and d.badges[b.key]) and value(b.stat) >= b.count then
			table.insert(out, b)
		end
	end
	return out
end
return M
