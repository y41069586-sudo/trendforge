--!strict
-- The floor plan of a building as squares: where one can walk, through which
-- doors, and who sees whom. Pure numbers, the engine writes the plan.
local M = {}
M.square = 2

export type Door = { id: string, along: string, line: number, from: number, to: number, open: boolean }
export type Plan = {
	w: number, h: number, x: number, z: number, rooms: { { string } }, floor: { { string } },
	under: { [number]: boolean }, doors: { Door }, pass: { [number]: Door }, by: { [string]: Door },
}
local function rows(text: string): { { string } }
	local out = {}
	for row in text:gmatch("[^/]+") do
		local list: { string } = {}
		for i = 1, #row do
			list[i] = row:sub(i, i)
		end
		out[#out + 1] = list
	end
	return out
end
-- Steps between two squares: right is even, down is odd.
local function edge(c: number, r: number, down: boolean): number
	return (r * 1000 + c) * 2 + (if down then 1 else 0)
end
function M.read(text: string): Plan
	local parts = text:split("|")
	local head = parts[1]:split(",")
	local plan: Plan = {
		w = tonumber(head[1]) :: number, h = tonumber(head[2]) :: number,
		x = tonumber(head[3]) :: number, z = tonumber(head[4]) :: number,
		rooms = rows(parts[2]), floor = rows(parts[3]), under = {}, doors = {}, pass = {}, by = {},
	}
	-- Between the feet of a wheel or a stand is room, but nobody goes there unless
	-- they have to: something turns or hangs in it.
	for r, row in plan.floor do
		for c, v in row do
			if v == "u" then
				row[c] = "."
				plan.under[r * 1000 + c] = true
			end
		end
	end
	for row in (parts[4] or ""):gmatch("[^/]+") do
		local v = row:split(",")
		local door: Door = {
			id = v[1], along = v[2], line = tonumber(v[3]) :: number,
			from = tonumber(v[4]) :: number, to = tonumber(v[5]) :: number, open = v[6] == "1",
		}
		table.insert(plan.doors, door)
		plan.by[door.id] = door
		for i = door.from, door.to do
			-- The square before the line, counted from 1.
			if door.along == "z" then
				plan.pass[edge(door.line, i + 1, false)] = door
			else
				plan.pass[edge(i + 1, door.line, true)] = door
			end
		end
	end
	return plan
end
function M.cell(p: Plan, x: number, z: number): (number, number)
	return math.clamp(math.floor((x - p.x) / M.square) + 1, 1, p.w), math.clamp(math.floor((z - p.z) / M.square) + 1, 1, p.h)
end
function M.middle(p: Plan, c: number, r: number): (number, number)
	return p.x + (c - 0.5) * M.square, p.z + (r - 0.5) * M.square
end
function M.room(p: Plan, x: number, z: number): string
	local c, r = M.cell(p, x, z)
	return p.rooms[r][c]
end
-- Is there no wall or shut door between two squares next to each other?
function M.joined(p: Plan, c: number, r: number, nc: number, nr: number): boolean
	local a, b = p.rooms[r] and p.rooms[r][c], p.rooms[nr] and p.rooms[nr][nc]
	if not a or not b or b == "#" or a == "#" then
		return false
	elseif a == b then
		return true
	end
	local door = p.pass[edge(math.min(c, nc), math.min(r, nr), nr ~= r)]
	return door ~= nil and door.open
end
local around = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }
-- The free square closest to a place.
function M.free(p: Plan, x: number, z: number): (number, number)
	local c, r = M.cell(p, x, z)
	if p.floor[r][c] == "." then
		return c, r
	end
	local best, bc, br = math.huge, c, r
	for q = math.max(1, r - 5), math.min(p.h, r + 5) do
		for k = math.max(1, c - 5), math.min(p.w, c + 5) do
			if p.floor[q][k] == "." then
				local mx, mz = M.middle(p, k, q)
				local far = (mx - x) ^ 2 + (mz - z) ^ 2 + (if p.rooms[q][k] == p.rooms[r][c] then 0 else 60)
				if far < best then
					best, bc, br = far, k, q
				end
			end
		end
	end
	return bc, br
end
-- Follows a straight line square by square. test says whether a square stops it.
local function trace(p: Plan, x: number, z: number, tx: number, tz: number, stops: (string, number) -> boolean): boolean
	local dx, dz = tx - x, tz - z
	local steps = math.max(1, math.ceil(math.max(math.abs(dx), math.abs(dz)) / (M.square * 0.24)))
	local c, r = M.cell(p, x, z)
	for i = 1, steps do
		local nc, nr = M.cell(p, x + dx * i / steps, z + dz * i / steps)
		if nc ~= c or nr ~= r then
			if nc ~= c and nr ~= r then
				-- Over a corner only if one of the two ways around is free.
				local one = M.joined(p, c, r, nc, r) and M.joined(p, nc, r, nc, nr)
				local two = M.joined(p, c, r, c, nr) and M.joined(p, c, nr, nc, nr)
				if not one and not two then
					return false
				end
			elseif not M.joined(p, c, r, nc, nr) then
				return false
			end
			c, r = nc, nr
			if stops(p.floor[r][c], r * 1000 + c) then
				return false
			end
		end
	end
	return true
end
function M.sees(p: Plan, x: number, z: number, tx: number, tz: number): boolean
	return trace(p, x, z, tx, tz, function(v)
		return v == "#"
	end)
end
-- Straight ahead without touching furniture, with a little room to both sides.
function M.clear(p: Plan, x: number, z: number, tx: number, tz: number): boolean
	local dx, dz = tx - x, tz - z
	local far = math.sqrt(dx * dx + dz * dz)
	if far < 0.01 then
		return true
	end
	local sx, sz = -dz / far * 0.8, dx / far * 0.8
	local c, r = M.cell(p, x, z)
	local ec, er = M.cell(p, tx, tz)
	-- Whoever stands in there or wants somebody in there goes in.
	local inside = p.under[r * 1000 + c] or p.under[er * 1000 + ec]
	local function stops(v: string, k: number): boolean
		return v ~= "." or (not inside and p.under[k] == true)
	end
	return trace(p, x + sx, z + sz, tx + sx, tz + sz, stops) and trace(p, x - sx, z - sz, tx - sx, tz - sz, stops)
end
-- The shortest way as places, corners cut where nothing stands. nil without one.
function M.way(p: Plan, x: number, z: number, tx: number, tz: number, limit: number?): { { x: number, z: number } }?
	local c, r = M.free(p, x, z)
	local ec, er = M.free(p, tx, tz)
	if p.floor[r][c] ~= "." or p.floor[er][ec] ~= "." then
		return nil
	end
	local function key(a: number, b: number): number
		return b * 1000 + a
	end
	local goal = key(ec, er)
	local function search(through: boolean): { [number]: number }
		local from: { [number]: number } = { [key(c, r)] = 0 }
		local queue, head = { key(c, r) }, 1
		while queue[head] and from[goal] == nil and head < (limit or 1e9) do
			local at = queue[head]
			head += 1
			local ac, ar = at % 1000, at // 1000
			for _, d in around do
				local nc, nr = ac + d[1], ar + d[2]
				local k = key(nc, nr)
				if
					nc >= 1 and nr >= 1 and nc <= p.w and nr <= p.h and from[k] == nil and p.floor[nr][nc] == "."
					and (through or not p.under[k]) and M.joined(p, ac, ar, nc, nr)
				then
					from[k] = at
					queue[#queue + 1] = k
				end
			end
		end
		return from
	end
	-- Around a wheel first, below it only if there is no other way.
	local from = search(false)
	if from[goal] == nil and next(p.under) then
		from = search(true)
	end
	if from[goal] == nil then
		return nil
	end
	local cells = {}
	local k = goal
	while k ~= 0 do
		local mx, mz = M.middle(p, k % 1000, k // 1000)
		table.insert(cells, 1, { x = mx, z = mz })
		k = from[k]
	end
	local out = {}
	local i = 1
	while i < #cells do
		local far = i + 1
		local top = math.min(#cells, i + 14)
		for j = top, i + 2, -1 do
			if M.clear(p, cells[i].x, cells[i].z, cells[j].x, cells[j].z) then
				far = j
				break
			end
		end
		table.insert(out, cells[far])
		i = far
	end
	if #out == 0 then
		table.insert(out, cells[#cells])
	end
	return out
end
function M.long(x: number, z: number, way: { { x: number, z: number } }): number
	local sum = 0
	for _, v in way do
		sum += math.sqrt((v.x - x) ^ 2 + (v.z - z) ^ 2)
		x, z = v.x, v.z
	end
	return sum
end
return M
