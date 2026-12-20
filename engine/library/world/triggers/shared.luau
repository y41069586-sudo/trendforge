--!strict
local M = {}
function M.inside(x: number, y: number, z: number, size: any): boolean
	return math.abs(x) * 2 <= size.X and math.abs(y) * 2 <= size.Y and math.abs(z) * 2 <= size.Z
end
function M.step(zone: any, key: any, inside: boolean): string?
	local old = zone[key]
	if inside and not old then
		if zone.mode == "once" and zone.used then
			return nil
		end
		zone.used = true
		zone[key] = "in"
		return "enter"
	elseif not inside and old == "in" then
		zone[key] = if zone.mode == "player" then "spent" else nil
		return "exit"
	end
	return nil
end
function M.stations(rooms: { any })
	local pending: { [string]: boolean } = {}
	local total = 0
	for _, room in rooms do
		if room.activity and not pending[room.id] then
			pending[room.id] = true
			total += 1
		end
	end
	local count = 0
	return function(id: string?): (boolean, string, boolean)
		local accepted = id ~= nil and pending[id] == true
		if accepted and id then
			pending[id] = nil
			count += 1
		end
		local done = count == total
		return accepted,
			(if done then "District online" else "Restore the stations") .. "  " .. count .. "/" .. total,
			done
	end
end
return M
