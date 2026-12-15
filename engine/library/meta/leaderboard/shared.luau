--!strict
local M = {}
-- names[i] is the Roblox name for row i, looked up on the server; without it
-- the row stays anonymous. Account keys are never shown.
function M.lines(rows: any, names: { [number]: string }?)
	local out = { "High scores" }
	for i, row in rows do
		local name = names and names[i]
		local who = if name then "   " .. name else ""
		table.insert(out, "#" .. i .. who .. "   " .. row.value)
	end
	return table.concat(out, "\n")
end
-- core/save keys scores as "u:<UserId>".
function M.userId(key: string): number?
	local id = string.match(key, "^u:(%d+)$")
	return if id then tonumber(id) else nil
end
return M
