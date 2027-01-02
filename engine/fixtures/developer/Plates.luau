--!strict
-- How far a tremor gets through metal that touches metal.
local M = {}
export type Plate = { name: string, x: number, z: number, wide: number, metal: boolean }
function M.touches(a: Plate, b: Plate): boolean
	local reach = (a.wide + b.wide) / 2 + 0.6
	return a.metal and b.metal and math.abs(a.x - b.x) <= reach and math.abs(a.z - b.z) <= reach
end
function M.under(plates: { Plate }, x: number, z: number): Plate?
	for _, p in plates do
		if math.abs(p.x - x) <= p.wide / 2 and math.abs(p.z - z) <= p.wide / 2 then
			return p
		end
	end
	return nil
end
-- Steps from one plate to every plate that is connected to it.
function M.reach(plates: { Plate }, from: Plate): { [string]: number }
	local far: { [string]: number } = {}
	if not from.metal then
		return far
	end
	far[from.name] = 0
	local open: { Plate } = {}
	table.insert(open, from :: any)
	while #open > 0 do
		local now = table.remove(open, 1) :: Plate
		for _, p in plates do
			if not far[p.name] and M.touches(now, p) then
				far[p.name] = far[now.name] + 1
				table.insert(open, p)
			end
		end
	end
	return far
end
return M
