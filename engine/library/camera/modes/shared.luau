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
M.rest = 9
local function flat(head: Three, spot: Three): (number, number)
	local x, z = spot[1] - head[1], spot[3] - head[3]
	local long = math.sqrt(x * x + z * z)
	if long < 0.05 then
		return 0, -1
	end
	return x / long, z / long
end
-- Over the right shoulder (side 1) or the left one (-1) down to the hands. The
-- head stays just outside of the picture and what lies behind the table is
-- still in it. head and spot are x, y, z.
function M.work(head: Three, spot: Three, side: number): (Three, Three)
	local x, z = flat(head, spot)
	local out = 2.3 * side
	return { head[1] - x * 0.3 - z * out, head[2] + 1.9, head[3] - z * 0.3 + x * out },
		{ spot[1] + x * 1.4, spot[2] + 0.5, spot[3] + z * 1.4 }
end
-- From the own eyes, a little ahead of them, so that the own hands are in the picture
-- and no back of a friend.
function M.eyes(head: Three, spot: Three): (Three, Three)
	local x, z = flat(head, spot)
	-- Whoever leans over a table leans back a little, or it would be a look from the ceiling.
	local far = math.sqrt((spot[1] - head[1]) ^ 2 + (spot[3] - head[3]) ^ 2)
	local ahead = math.clamp(far - 1.9, -1.1, 0.45)
	return { head[1] + x * ahead, head[2] + 0.75, head[3] + z * ahead }, { spot[1] + x * 0.5, spot[2] + 0.15, spot[3] + z * 0.5 }
end
-- What the work is meant for lies further away: a pot one throws into, a guest
-- one hands it to. Then one sees whoever does it from behind, and the goal.
function M.aims(spot: Three, goal: Three?): boolean
	if not goal then
		return false
	end
	local x, z = goal[1] - spot[1], goal[3] - spot[3]
	local far = math.sqrt(x * x + z * z)
	return far > 4 and far < 60
end
function M.aim(head: Three, spot: Three, goal: Three, side: number): (Three, Three)
	local x, z = flat(head, goal)
	local out = 2.2 * side
	-- The place they work at stays in the picture too, it carries the button.
	local behind = -((spot[1] - head[1]) * x + (spot[3] - head[3]) * z)
	local back = math.max(5, behind + 5)
	return { head[1] - x * back - z * out, head[2] + 2.4, head[3] - z * back + x * out },
		{ goal[1] - x * 1.5, goal[2] - 0.6, goal[3] - z * 1.5 }
end
-- Under a low ceiling the camera stays close, or beams, lamps and hoods hang
-- before it. `room` is the free height over the head, nil under the open sky.
-- Over both shoulders something stands in the way to the wide view: then the hands
-- are shown from close by. A camera pushed into the own head shows neither.
function M.wide(right: number, left: number): boolean
	return math.max(right, left) >= 0.7
end
function M.under(room: number?): number?
	if not room or room >= 16 then
		return nil
	end
	return math.clamp(room * 1.1 + 1.5, 8, 15)
end
-- Where a camera has to stand so that people are in the picture and nothing hangs
-- right before it. `free` says how far one gets from their middle in a direction,
-- `sees` which share of them is seen from there (0 to 1) and how much of the picture
-- something near covers (0 to 1).
function M.vantage(reach: number, free: (Three) -> number, sees: (Three, number) -> (number, number)): (Three, number)
	local best, far, most = { 0, 0.4, 1 }, math.min(reach, 8), -math.huge
	for _, lift in { 0.3, 0.55 } do
		for i = 0, 15 do
			local a = i / 16 * math.pi * 2
			local flat_ = math.cos(lift)
			local way = { math.sin(a) * flat_, math.sin(lift), math.cos(a) * flat_ }
			local long = math.min(reach, free(way) - 0.8)
			if long >= 4 then
				local seen, near = sees(way, long)
				local worth = seen * 2 + long / reach - near * 2 - (if lift > 0.4 then 0.1 else 0)
				if worth > most then
					best, far, most = way, long, worth
				end
			end
		end
	end
	return best, far
end
return M
