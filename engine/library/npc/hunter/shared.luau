--!strict
-- Rules of being hunted in a maze: ways, what a hunter sees, how close it feels
-- and what bringing out several things at once pays.
local M = {}

-- Mazes --------------------------------------------------------------------
-- Rows of letters, separated by "/". # wall, . floor, s safe place, o something
-- to pick up, h home of the hunter, d door. Odd columns and rows are corridors,
-- even ones the thin walls between them.
export type Maze = { w: number, h: number, cells: { { string } }, xs: { number }, zs: { number }, wide: number, deep: number }
local corridor, wall = 12, 4
local function lines(n: number): ({ number }, number)
	local out, at = {}, 0
	for i = 1, n do
		local size = if i % 2 == 0 then corridor else wall
		out[i] = at + size / 2
		at += size
	end
	for i = 1, n do
		out[i] -= at / 2
	end
	return out, at
end
function M.maze(text: string): Maze
	local cells = {}
	for row in text:gmatch("[^/]+") do
		local list = {}
		for c in row:gmatch(".") do
			table.insert(list, c)
		end
		table.insert(cells, list)
	end
	local xs, wide = lines(#cells[1])
	local zs, deep = lines(#cells)
	return { w = #cells[1], h = #cells, cells = cells, xs = xs, zs = zs, wide = wide, deep = deep }
end
-- The cell somebody stands in, by the closest middle.
function M.cell(maze: Maze, x: number, z: number): (number, number)
	local function closest(list: { number }, v: number): number
		local best = 1
		for i, at in list do
			local size = if i % 2 == 0 then corridor else wall
			if math.abs(v - at) <= size / 2 then
				return i
			elseif math.abs(v - at) < math.abs(v - list[best]) then
				best = i
			end
		end
		return best
	end
	return closest(maze.xs, x), closest(maze.zs, z)
end
function M.open(maze: Maze, c: number, r: number, hunter: boolean): boolean
	local row = maze.cells[r]
	local what = row and row[c]
	return what ~= nil and what ~= "#" and not (hunter and (what == "s" or what == "d"))
end
function M.list(maze: Maze, letter: string): { { c: number, r: number } }
	local out = {}
	for r, row in maze.cells do
		for c, what in row do
			if what == letter then
				table.insert(out, { c = c, r = r })
			end
		end
	end
	return out
end
local around = { { 0, -1 }, { 1, 0 }, { 0, 1 }, { -1, 0 } }
-- The shortest way as a list of cells, without the first one. nil if there is none.
function M.way(maze: Maze, c: number, r: number, tc: number, tr: number, anybody: boolean?): { { c: number, r: number } }?
	local hunter = not anybody
	if not M.open(maze, tc, tr, hunter) then
		return nil
	end
	local from: { [number]: number } = {}
	local function key(a: number, b: number): number
		return b * 1000 + a
	end
	local queue, head = { { c = c, r = r } }, 1
	from[key(c, r)] = 0
	while queue[head] do
		local at = queue[head]
		head += 1
		if at.c == tc and at.r == tr then
			local out = {}
			local k = key(tc, tr)
			while from[k] ~= 0 do
				table.insert(out, 1, { c = k % 1000, r = k // 1000 })
				k = from[k]
			end
			return out
		end
		for _, d in around do
			local nc, nr = at.c + d[1], at.r + d[2]
			if M.open(maze, nc, nr, hunter) and from[key(nc, nr)] == nil then
				from[key(nc, nr)] = key(at.c, at.r)
				table.insert(queue, { c = nc, r = nr })
			end
		end
	end
	return nil
end
-- Nobody is seen through a wall.
function M.sees(maze: Maze, x: number, z: number, tx: number, tz: number, sight: number): boolean
	local dx, dz = tx - x, tz - z
	local far = math.sqrt(dx * dx + dz * dz)
	if far > sight then
		return false
	end
	for i = 1, math.ceil(far / 2) do
		local k = math.min(1, i * 2 / far)
		local c, r = M.cell(maze, x + dx * k, z + dz * k)
		if maze.cells[r][c] == "#" then
			return false
		end
	end
	return true
end
-- How loud the heart beats, 0 far away, 1 right behind.
function M.dread(far: number, hunted: boolean): number
	local near = math.clamp(1 - (far - 6) / (if hunted then 60 else 34), 0, 1)
	return if hunted then math.max(0.35, near) else near * 0.6
end
-- What carrying more at once pays: the last piece is worth the most.
function M.pay(value: number, n: number): number
	return math.floor(value * n * (1 + 0.25 * (n - 1)) + 0.5)
end

-- Progress ----------------------------------------------------------------
function M.count(d: any, area: string): number
	return d.out and d.out[area] or 0
end
-- The first maze somebody still has to empty far enough.
function M.stage(d: any, mazes: { any }): number
	for i, maze in mazes do
		if M.count(d, maze.area) < maze.need then
			return i
		end
	end
	return #mazes
end
function M.unlocked(d: any, mazes: { any }, i: number): boolean
	return i <= M.stage(d, mazes)
end
-- After the last maze is emptied it goes on: every few more things out of it the
-- hunters notice that person sooner and run a little faster, and everything pays more.
M.deep = 12
function M.danger(d: any, mazes: { any }): number
	local last = mazes[#mazes]
	if M.stage(d, mazes) < #mazes then
		return 0
	end
	return math.min(20, math.max(0, M.count(d, last.area) - last.need) // M.deep)
end
function M.harder(danger: number): (number, number, number)
	return 1 + math.min(0.18, danger * 0.03), 1 + math.min(0.4, danger * 0.06), 1 + danger * 0.25
end
function M.level(d: any, key: string): number
	return d.gear and d.gear[key] or 0
end
-- What the gear of somebody is worth: how much fits in, how far one is noticed,
-- and how long a sprint lasts.
function M.worth(d: any, carry: number, seconds: number): (number, number, number)
	return carry + M.level(d, "bag"), 0.88 ^ M.level(d, "soles"), seconds * (1 + 0.22 * M.level(d, "sprint"))
end

-- Words --------------------------------------------------------------------
export type Say = {
	have: number, need: number, carried: number, limit: number, hunted: boolean, inside: boolean,
	many: string, one: string, hunter: string, best: number, last: boolean, place: string,
	offer: { name: string, price: number }?,
	danger: number?,
}
function M.goal(s: Say): (string, string)
	if s.hunted then
		return `{s.hunter} is after you!`, "Around the corners or onto a green pad"
	elseif s.carried >= s.limit then
		return "Your bag is full, to a green pad!", "Only there it is yours"
	elseif s.carried > 0 then
		return `Bring {s.carried} {if s.carried == 1 then s.one else s.many} to a green pad`, "Or take more first, several at once pay better"
	elseif s.offer then
		return `Get better gear: {s.offer.name}`, `You can afford it for {s.offer.price} coins`
	elseif s.last and s.have >= s.need then
		if s.best < s.limit then
			return `Bring out {s.best + 1} {s.many} at once`, `Your best is {s.best}`
		end
		local danger = s.danger or 0
		if danger >= 20 then
			return `Fill your bag with {s.limit} {s.many} again`, "It cannot get more dangerous"
		end
		return `Danger {danger + 1}: bring out {s.many} ({(s.have - s.need) % M.deep}/{M.deep})`, `{s.hunter} gets faster, but everything pays more`
	elseif not s.inside then
		return `Go into {s.place}`, `{s.have} of {s.need} {s.many} are out`
	end
	return `Bring out {s.many} ({s.have}/{s.need})`, `Keep away from {s.hunter}`
end
return M
