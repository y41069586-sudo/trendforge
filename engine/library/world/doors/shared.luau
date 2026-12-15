--!strict
local M = {}
function M.unlock(d: any, keys: any, levers: any, code: string): boolean
	if d.open or (d.key and not keys[d.key]) or (d.lever and not levers[d.lever]) or (d.code and code ~= d.code) then
		return false
	end
	d.open = true
	return true
end
-- Which key ring a player uses: one shared ring for the team, or one per player.
function M.ring(rings: any, owner: any, team: boolean): any
	local id = if team then "team" else owner
	rings[id] = rings[id] or {}
	return rings[id]
end
-- Hinge on the edge of the wider horizontal side. Returns the local hinge offset and the swing axis.
function M.hinge(sx: number, sz: number): (number, number, string)
	if sx >= sz then
		return -sx / 2, 0, "x"
	end
	return 0, -sz / 2, "z"
end
return M
