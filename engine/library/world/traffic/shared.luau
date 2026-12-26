--!strict
-- Ways through a town: around every block one lane for cars that only ever turn
-- right, so nobody meets anybody, and one path on the pavement.
local M = {}
export type Loop = { x0: number, x1: number, z0: number, z1: number, round: number, long: number, back: boolean }
function M.blocks(city: any, step: number): { { number } }
	local function along(from: number, sizes: { number }): { { number } }
		local out, at = {}, from + city.street
		for _, s in sizes do
			table.insert(out, { at, at + s })
			at += s + city.street
		end
		return out
	end
	local out = {}
	local rows = along(city.at[2] * step, city.rows)
	for _, c in along(city.at[1] * step, city.columns) do
		for _, r in rows do
			table.insert(out, { c[1], c[2], r[1], r[2] })
		end
	end
	return out
end
function M.loop(b: { number }, out: number, round: number, back: boolean): Loop
	local x0, x1, z0, z1 = b[1] - out, b[2] + out, b[3] - out, b[4] + out
	local long = 2 * (x1 - x0 + z1 - z0) - 8 * round + 2 * math.pi * round
	return { x0 = x0, x1 = x1, z0 = z0, z1 = z1, round = round, long = long, back = back }
end
-- Where somebody is after `s` studs, and which way they look (0 to -z, growing
-- to the right). Clockwise seen from above, back the other way round.
function M.at(l: Loop, s: number): (number, number, number)
	local r = l.round
	local w, d = l.x1 - l.x0 - 2 * r, l.z1 - l.z0 - 2 * r
	local arc = math.pi / 2 * r
	s = (if l.back then -s else s) % l.long
	local x, z, yaw = 0, 0, 0
	local sides = {
		{ w, l.x0 + r, l.z0, 1, 0, math.pi / 2, l.x1 - r, l.z0 + r },
		{ d, l.x1, l.z0 + r, 0, 1, math.pi, l.x1 - r, l.z1 - r },
		{ w, l.x1 - r, l.z1, -1, 0, math.pi * 1.5, l.x0 + r, l.z1 - r },
		{ d, l.x0, l.z1 - r, 0, -1, 0, l.x0 + r, l.z0 + r },
	}
	for _, e in sides do
		if s < e[1] then
			x, z, yaw = e[2] + e[4] * s, e[3] + e[5] * s, e[6]
			break
		end
		s -= e[1]
		if s < arc then
			local a = e[6] + s / r
			-- A corner turns around its middle, the way out is to the left.
			x, z, yaw = e[7] - math.cos(a) * r, e[8] - math.sin(a) * r, a
			break
		end
		s -= arc
	end
	return x, z, if l.back then yaw + math.pi else yaw
end
-- How fast somebody may go with something `room` studs ahead.
function M.pace(room: number, most: number): number
	return math.clamp((room - 9) * 1.6, 0, most)
end
return M
