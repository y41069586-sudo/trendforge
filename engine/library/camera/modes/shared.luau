--!strict
local M = {}
export type Three = { number }
function M.scripted(mode: string)
	return mode == "overhead" or mode == "fixed" or mode == "vehicle"
end
function M.valid(mode: string, arg: any)
	if mode == "vehicle" or mode == "fixed" then
		return arg ~= nil
	end
	return mode == "default" or mode == "first" or mode == "shoulder" or mode == "overhead"
end
-- As high as a table: that is where hands work. Not the floor, not a sign.
function M.desk(feet: number, spot: number): boolean
	return spot - feet >= 1.4 and spot - feet <= 5.6
end
-- Pressed again at the same place within these seconds means working there.
M.again = 5
-- And so long after the last press the view goes back by itself.
M.rest = 6
-- Over the right shoulder down to the hands. The head stays just outside of the
-- picture and what lies behind the table is still in it. head and spot are x, y, z.
function M.work(head: Three, spot: Three): (Three, Three)
	local x, z = spot[1] - head[1], spot[3] - head[3]
	local flat = math.sqrt(x * x + z * z)
	if flat < 0.05 then
		x, z, flat = 0, -1, 1
	end
	x, z = x / flat, z / flat
	return { head[1] - x * 0.3 - z * 2.3, head[2] + 1.9, head[3] - z * 0.3 + x * 2.3 },
		{ spot[1] + x * 1.4, spot[2] + 0.5, spot[3] + z * 1.4 }
end
return M
