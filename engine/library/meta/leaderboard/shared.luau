--!strict
local M = {}
-- names[i] is the Roblox name for row i, looked up on the server; without it
-- the row stays anonymous. Account keys are never shown.
function M.lines(rows: any, names: { [number]: string }?, title: string?, short: ((number) -> string)?)
	local out = { title or "High scores" }
	for i, row in rows do
		local name = names and names[i]
		local who = if name then "   " .. name else ""
		table.insert(out, "#" .. i .. who .. "   " .. (if short then short(row.value) else row.value))
	end
	return table.concat(out, "\n")
end
-- core/save keys scores as "u:<UserId>".
function M.userId(key: string): number?
	local id = string.match(key, "^u:(%d+)$")
	return if id then tonumber(id) else nil
end
-- Best first, equal ones by their key so the board does not flicker.
function M.order(rows: { any }, count: number): { any }
	local list = table.clone(rows)
	table.sort(list, function(a: any, b: any)
		return if a.value == b.value then a.key < b.key else a.value > b.value
	end)
	local out = {}
	for i = 1, math.min(count, #list) do
		if list[i].value > 0 then
			table.insert(out, list[i])
		end
	end
	return out
end
return M
