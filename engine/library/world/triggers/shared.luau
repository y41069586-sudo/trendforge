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
return M
