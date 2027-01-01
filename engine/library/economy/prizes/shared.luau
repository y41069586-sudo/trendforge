--!strict
-- What a prize is called and looks like, the same everywhere in a game.
local M = {}
local known: { [string]: any } = {
	coins = { name = "coins", icon = "coins", color = "#ffc93c" },
	points = { name = "XP", icon = "star", color = "#7cc7ff" },
	item = { icon = "crate", color = "#c9a06a" },
	effect = { icon = "flask", color = "#a98bff" },
	gear = { icon = "shield", color = "#b7c4d1" },
	cosmetic = { icon = "crown", color = "#ff9bd2" },
	blade = { icon = "sword", color = "#cfd8dc" },
	gun = { icon = "bolt", color = "#cfd8dc" },
	power = { icon = "bolt", color = "#ffd34d" },
	pet = { icon = "paw", color = "#f0a860" },
}
--- name, icon and color of a prize. looks are the words of the game itself.
function M.look(looks: { any }, prize: any): any
	for _, one in looks do
		if one.kind == prize.kind and (one.key == prize.key or one.key == "") then
			return one
		end
	end
	local base = known[prize.kind] or known.item
	return { name = base.name or prize.key, icon = base.icon, color = base.color }
end
function M.words(looks: { any }, list: { any }): string
	local out = {}
	for _, prize in list do
		local name = M.look(looks, prize).name
		if prize.kind == "effect" then
			table.insert(out, `{name} {math.floor(prize.amount)}s`)
		elseif prize.amount == 1 then
			table.insert(out, name)
		else
			table.insert(out, `{math.floor(prize.amount)} {name}`)
		end
	end
	return table.concat(out, ", ")
end
return M
