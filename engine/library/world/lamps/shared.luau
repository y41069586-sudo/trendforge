--!strict
local M = {}
-- Which lamps shine: the nearest by the edge of their light. One that shines already
-- keeps a small lead, so two at the same distance do not take turns.
function M.pick(rows: { { far: number, on: boolean } }, most: number): { boolean }
	local order = {}
	for i in rows do
		order[i] = i
	end
	local function rank(i: number): number
		return rows[i].far - (if rows[i].on then 6 else 0)
	end
	table.sort(order, function(a, b)
		local x, y = rank(a), rank(b)
		return if x == y then a < b else x < y
	end)
	local out = {}
	for place, i in order do
		out[i] = place <= most
	end
	return out
end
-- One step of fading, a whole fade takes `long` seconds.
function M.fade(now: number, goal: number, own: number, dt: number, long: number): number
	local step = own * dt / long
	return if now < goal then math.min(goal, now + step) else math.max(goal, now - step)
end
return M
