--!strict
-- Where things lie on a map, as pure numbers. A yaw of 0 looks to -z, which is north.
local M = {}
--- The biggest things, drawn from low to high. rows are {x, z, w, d, yaw, y, hex}.
function M.pack(rows: { any }, limit: number): { any }
	local list = table.clone(rows)
	table.sort(list, function(a: any, b: any): boolean
		return a[3] * a[4] > b[3] * b[4]
	end)
	local out = table.move(list, 1, math.min(limit, #list), 1, {})
	table.sort(out, function(a: any, b: any): boolean
		return if a[6] == b[6] then a[3] * a[4] > b[3] * b[4] else a[6] < b[6]
	end)
	return out
end
--- Middle and half width of everything, for the big map.
function M.bounds(rows: { any }): (number, number, number)
	local x1: number, z1: number = math.huge, math.huge
	local x2: number, z2: number = -math.huge, -math.huge
	for _, r in rows do
		local wide = (math.abs(math.cos(r[5])) * r[3] + math.abs(math.sin(r[5])) * r[4]) / 2
		local deep = (math.abs(math.sin(r[5])) * r[3] + math.abs(math.cos(r[5])) * r[4]) / 2
		local x: number, z: number = r[1], r[2]
		x1 = math.min(x1, x - wide)
		x2 = math.max(x2, x + wide)
		z1 = math.min(z1, z - deep)
		z2 = math.max(z2, z + deep)
	end
	if x1 > x2 then
		return 0, 0, 100
	end
	return (x1 + x2) / 2, (z1 + z2) / 2, math.max(x2 - x1, z2 - z1) / 2
end
--- A place on a map: -1 to 1 to the right and down, when yaw looks up.
function M.place(x: number, z: number, yaw: number, range: number): (number, number)
	local sin, cos = math.sin(yaw), math.cos(yaw)
	return (x * cos - z * sin) / range, (x * sin + z * cos) / range
end
--- Holds a place inside the map. Returns whether it lay outside.
function M.hold(x: number, y: number, round: boolean, most: number): (number, number, boolean)
	local far = if round then math.sqrt(x * x + y * y) else math.max(math.abs(x), math.abs(y))
	if far <= most then
		return x, y, false
	end
	return x / far * most, y / far * most, true
end
--- Where a direction stands on a strip that shows so many degrees: -1 to 1, or nil outside.
function M.strip(yaw: number, x: number, z: number, degrees: number): number?
	local off = (math.atan2(x, -z) + yaw + math.pi) % (2 * math.pi) - math.pi
	local at = math.deg(off) / (degrees / 2)
	return if math.abs(at) <= 1 then at else nil
end
return M
