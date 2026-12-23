--!strict
local M = {}
function M.upgrade(d: any, key: string)
	d.upgrades = d.upgrades or {}
	if d.upgrades[key] then
		return false
	end
	d.upgrades[key] = true
	return true
end
-- Goods step up with their price. The rank gives a card its colour and tells
-- at a glance what is worth saving for.
M.ranks = {
	{ name = "Common", color = "43b649" },
	{ name = "Rare", color = "2b8cf0" },
	{ name = "Epic", color = "a045f0" },
	{ name = "Legendary", color = "f29a1c" },
	{ name = "Secret", color = "17171f" },
}
function M.rank(place: number, count: number): { name: string, color: string }
	if count <= 1 then
		return M.ranks[2]
	end
	return M.ranks[1 + math.floor((place - 1) / (count - 1) * (#M.ranks - 1) + 0.5)]
end
return M
