--!strict
-- Puts rooms together on a grid: one way from the start to the end, side rooms,
-- special places where they belong. The same seed gives the same rooms, and what
-- comes out was walked through before anybody builds it. No Roblox in here.
local M = {}
export type Kind = { key: string, wide: number, deep: number, where: string, weight: number, most: number, at: number }
export type Room = { id: number, kind: string, x: number, z: number, wide: number, deep: number, depth: number, side: boolean }
-- The wall on the side `way` of the cell x,z of room a leads to room b.
export type Door = { a: number, b: number, x: number, z: number, way: number }
export type Plan = { seed: number, rooms: { Room }, doors: { Door }, finish: number }
export type Rules = { length: number, sides: number, kinds: { Kind } }
M.ways = { { 1, 0 }, { 0, 1 }, { -1, 0 }, { 0, -1 } }

--- Numbers from 0 to 1, the same ones for the same seed on every machine.
function M.dice(seed: number): () -> number
	local s = bit32.bxor(bit32.band(math.floor(seed), 0xffffffff), 0x9e3779b9)
	if s == 0 then
		s = 1
	end
	local function roll(): number
		s = bit32.bxor(s, bit32.lshift(s, 13))
		s = bit32.bxor(s, bit32.rshift(s, 17))
		s = bit32.bxor(s, bit32.lshift(s, 5))
		return s / 4294967296
	end
	-- Seeds next to each other begin alike.
	for _ = 1, 8 do
		roll()
	end
	return roll
end
local function key(x: number, z: number): string
	return `{x},{z}`
end
local function shuffled<T>(list: { T }, roll: () -> number): { T }
	local out = table.clone(list)
	for i = #out, 2, -1 do
		local k = 1 + math.floor(roll() * i)
		out[i], out[k] = out[k], out[i]
	end
	return out
end
-- Kinds in the order they are tried, likely ones first more often.
local function drawn(list: { Kind }, roll: () -> number): { Kind }
	local rows: { { kind: Kind, n: number } } = {}
	for _, kind in list do
		table.insert(rows, { kind = kind, n = roll() ^ (1 / math.max(kind.weight, 0.01)) })
	end
	table.sort(rows, function(a: { kind: Kind, n: number }, b: { kind: Kind, n: number })
		return a.n > b.n
	end)
	local out = {}
	for _, row in rows do
		table.insert(out, row.kind)
	end
	return out
end
--- What is wrong with the rules, in words. Empty when they can be built.
function M.problems(rules: Rules): { string }
	local out = {}
	local has: { [string]: number } = { start = 0, finish = 0, way = 0, side = 0 }
	local seen: { [string]: boolean } = {}
	local fixed = 0
	for _, kind in rules.kinds do
		if seen[kind.key] then
			table.insert(out, `Two kinds are called {kind.key}`)
		end
		seen[kind.key] = true
		if kind.at > 0 then
			fixed += 1
		elseif kind.where == "any" then
			has.way += 1
			has.side += 1
		else
			has[kind.where] = (has[kind.where] or 0) + 1
		end
	end
	if has.start == 0 or has.finish == 0 then
		table.insert(out, "One kind has to be the start and one the finish")
	end
	if has.way == 0 and rules.length > 2 + fixed then
		table.insert(out, "No kind may stand on the way")
	end
	if rules.sides > 0 and has.side == 0 then
		table.insert(out, "There are side rooms and no kind for them")
	end
	if fixed > rules.length - 2 then
		table.insert(out, "More fixed places than rooms on the way")
	end
	return out
end

local function attempt(rules: Rules, seed: number): Plan?
	local roll = M.dice(seed)
	local rooms: { Room } = {}
	local doors: { Door } = {}
	local taken: { [string]: number } = {}
	local used: { [string]: number } = {}
	local function free(x: number, z: number, wide: number, deep: number): boolean
		for dx = 0, wide - 1 do
			for dz = 0, deep - 1 do
				if taken[key(x + dx, z + dz)] then
					return false
				end
			end
		end
		return true
	end
	local function put(kind: Kind, x: number, z: number, wide: number, deep: number, depth: number, side: boolean): Room
		local room = { id = #rooms + 1, kind = kind.key, x = x, z = z, wide = wide, deep = deep, depth = depth, side = side }
		table.insert(rooms, room)
		used[kind.key] = (used[kind.key] or 0) + 1
		for dx = 0, wide - 1 do
			for dz = 0, deep - 1 do
				taken[key(x + dx, z + dz)] = room.id
			end
		end
		return room
	end
	local function back()
		local room = table.remove(rooms) :: Room
		used[room.kind] -= 1
		for dx = 0, room.wide - 1 do
			for dz = 0, room.deep - 1 do
				taken[key(room.x + dx, room.z + dz)] = nil
			end
		end
		table.remove(doors)
	end
	-- Sets one of the kinds against a wall of this room, or nothing when none fits.
	local function grow(from: Room, kinds: { Kind }, side: boolean): Room?
		local exits: { { x: number, z: number, way: number } } = {}
		for dx = 0, from.wide - 1 do
			for dz = 0, from.deep - 1 do
				for way, d in M.ways do
					if not taken[key(from.x + dx + d[1], from.z + dz + d[2])] then
						table.insert(exits, { x = from.x + dx, z = from.z + dz, way = way })
					end
				end
			end
		end
		exits = shuffled(exits, roll)
		for _, kind in drawn(kinds, roll) do
			if (used[kind.key] or 0) >= kind.most then
				continue
			end
			local turned = roll() < 0.5
			local wide, deep = if turned then kind.deep else kind.wide, if turned then kind.wide else kind.deep
			for _, exit in exits do
				local d = M.ways[exit.way]
				-- The cell behind the door is one of the new room, which one is drawn.
				local slide = math.floor(roll() * (if d[1] ~= 0 then deep else wide))
				local x = exit.x + (if d[1] > 0 then 1 elseif d[1] < 0 then -wide else -slide)
				local z = exit.z + (if d[2] > 0 then 1 elseif d[2] < 0 then -deep else -slide)
				if free(x, z, wide, deep) then
					local room = put(kind, x, z, wide, deep, from.depth + 1, side)
					table.insert(doors, { a = from.id, b = room.id, x = exit.x, z = exit.z, way = exit.way })
					return room
				end
			end
		end
		return nil
	end
	local function of(where: string): { Kind }
		local out = {}
		for _, kind in rules.kinds do
			if kind.at <= 0 and (kind.where == where or (kind.where == "any" and (where == "way" or where == "side"))) then
				table.insert(out, kind)
			end
		end
		return out
	end
	local fixed: { [number]: Kind } = {}
	for _, kind in rules.kinds do
		if kind.at > 0 then
			local step = math.clamp(math.floor(1.5 + kind.at * (rules.length - 1)), 2, rules.length - 1)
			while fixed[step] do
				step = if step >= rules.length - 1 then 2 else step + 1
			end
			fixed[step] = kind
		end
	end
	local first = drawn(of("start"), roll)[1]
	local last = put(first, 0, 0, first.wide, first.deep, 1, false)
	local way = of("way")
	local tries = 0
	while #rooms < rules.length do
		tries += 1
		if tries > rules.length * 12 then
			return nil
		end
		local step = #rooms + 1
		local kinds: { Kind }
		if step == rules.length then
			kinds = of("finish")
		elseif fixed[step] then
			kinds = { fixed[step] }
		else
			kinds = {}
			-- The same room twice in a row reads as a mistake.
			for _, kind in way do
				if kind.key ~= last.kind or #way == 1 then
					table.insert(kinds, kind)
				end
			end
		end
		local room = grow(last, kinds, false)
		if room then
			last = room
		elseif #rooms > 1 then
			back()
			last = rooms[#rooms]
		else
			return nil
		end
	end
	local finish = last.id
	local missing = rules.sides
	local asked = 0
	while missing > 0 do
		asked += 1
		if asked > rules.sides * 20 then
			return nil
		end
		-- Nothing opens behind the finish, and two side rooms in a row at most.
		local from = rooms[1 + math.floor(roll() * #rooms)]
		if from.id ~= finish and (not from.side or roll() < 0.35) and grow(from, of("side"), true) then
			missing -= 1
		end
	end
	return { seed = seed, rooms = rooms, doors = doors, finish = finish }
end

--- Walks the plan from the start. Says what is wrong, or nil.
function M.wrong(plan: Plan, rules: Rules): string?
	local cells: { [string]: number } = {}
	for _, room in plan.rooms do
		for dx = 0, room.wide - 1 do
			for dz = 0, room.deep - 1 do
				local k = key(room.x + dx, room.z + dz)
				if cells[k] then
					return `Rooms {cells[k]} and {room.id} stand in each other`
				end
				cells[k] = room.id
			end
		end
	end
	local next_: { [number]: { number } } = {}
	for _, door in plan.doors do
		local d = M.ways[door.way]
		if cells[key(door.x, door.z)] ~= door.a or cells[key(door.x + d[1], door.z + d[2])] ~= door.b then
			return `The door from {door.a} to {door.b} leads nowhere`
		end
		next_[door.a] = next_[door.a] or {}
		next_[door.b] = next_[door.b] or {}
		table.insert(next_[door.a], door.b)
		table.insert(next_[door.b], door.a)
	end
	local seen, list = { [1] = true }, { 1 }
	while #list > 0 do
		for _, id in next_[table.remove(list) :: number] or {} do
			if not seen[id] then
				seen[id] = true
				table.insert(list, id)
			end
		end
	end
	for _, room in plan.rooms do
		if not seen[room.id] then
			return `Nobody gets into room {room.id}`
		end
	end
	local finish = plan.rooms[plan.finish]
	if not finish or finish.depth ~= rules.length then
		return "The finish is not at the end of the way"
	end
	if #(next_[plan.finish] or {}) ~= 1 then
		return "The finish has a second door"
	end
	for _, kind in rules.kinds do
		local n = 0
		for _, room in plan.rooms do
			n += if room.kind == kind.key then 1 else 0
		end
		if n > kind.most then
			return `{kind.key} stands there {n} times`
		end
		if kind.at > 0 and n ~= 1 then
			return `{kind.key} is missing`
		end
	end
	return nil
end
--- A plan for this seed. Rules nothing fits into are an error, not a smaller map.
function M.make(rules: Rules, seed: number): Plan
	local problems = M.problems(rules)
	assert(#problems == 0, table.concat(problems, "; "))
	for try = 0, 60 do
		local plan = attempt(rules, seed + try * 7919)
		if plan and not M.wrong(plan, rules) then
			plan.seed = seed
			return plan
		end
	end
	error("No map fits these rules: fewer side rooms, or a higher `most`")
end
--- The room at a place, measured in cells from the corner of the start.
function M.at(plan: Plan, x: number, z: number): Room?
	for _, room in plan.rooms do
		if x >= room.x and z >= room.z and x < room.x + room.wide and z < room.z + room.deep then
			return room
		end
	end
	return nil
end

export type Thing = { name: string, count: number, near: string, span: number }
export type Spot = { name: string, x: number, z: number, turn: number, span: number }
-- Places for the doors of a room, in studs from its corner, a step inside.
local function gaps(plan: Plan, room: Room, cell: number): { { number } }
	local out = {}
	for _, door in plan.doors do
		local d = M.ways[door.way]
		local x, z = door.x, door.z
		local inward = -1
		if door.b == room.id then
			x, z, inward = x + d[1], z + d[2], 1
		elseif door.a ~= room.id then
			continue
		end
		-- From the middle of the cell to its wall, and two and a half studs back.
		local reach = (cell / 2 - 2.5) * -inward
		table.insert(out, { (x - room.x + 0.5) * cell + d[1] * reach, (z - room.z + 0.5) * cell + d[2] * reach })
	end
	return out
end
-- Whether one gets from every door to every other and to the middle.
local function open(things: { Spot }, doors: { { number } }, wide: number, deep: number): boolean
	local step = 2
	local nx, nz = math.floor(wide / step), math.floor(deep / step)
	local function shut(ix: number, iz: number): boolean
		if ix < 0 or iz < 0 or ix >= nx or iz >= nz then
			return true
		end
		local x, z = (ix + 0.5) * step, (iz + 0.5) * step
		for _, t in things do
			if (t.x - x) ^ 2 + (t.z - z) ^ 2 < (t.span / 2 + 1.4) ^ 2 then
				return true
			end
		end
		return false
	end
	local function cellOf(at: { number }): (number, number)
		return math.clamp(math.floor(at[1] / step), 0, nx - 1), math.clamp(math.floor(at[2] / step), 0, nz - 1)
	end
	local goals = table.clone(doors)
	if #goals == 0 then
		return true
	end
	local sx, sz = cellOf(goals[1])
	if shut(sx, sz) then
		return false
	end
	local seen, list = { [key(sx, sz)] = true }, { { sx, sz } }
	while #list > 0 do
		local at = table.remove(list) :: { number }
		for _, d in M.ways do
			local x, z = at[1] + d[1], at[2] + d[2]
			if not seen[key(x, z)] and not shut(x, z) then
				seen[key(x, z)] = true
				table.insert(list, { x, z })
			end
		end
	end
	for _, goal in goals do
		local x, z = cellOf(goal)
		if not seen[key(x, z)] then
			return false
		end
	end
	return true
end
--- Where the things of a room stand: along the walls with their back to them, in
--- the corners or in the middle, apart from each other and never in the way.
function M.furnish(plan: Plan, room: Room, cell: number, things: { Thing }): { Spot }
	local roll = M.dice(plan.seed * 131 + room.id * 977)
	local wide, deep = room.wide * cell, room.deep * cell
	local doors = gaps(plan, room, cell)
	local out: { Spot } = {}
	local function fits(x: number, z: number, span: number): boolean
		for _, t in out do
			if (t.x - x) ^ 2 + (t.z - z) ^ 2 < ((t.span + span) / 2 + 0.6) ^ 2 then
				return false
			end
		end
		for _, d in doors do
			if (d[1] - x) ^ 2 + (d[2] - z) ^ 2 < (span / 2 + 3.4) ^ 2 then
				return false
			end
		end
		return true
	end
	-- Large things first, small ones find a place between them.
	local order = table.clone(things)
	table.sort(order, function(a: Thing, b: Thing)
		if a.span == b.span then
			return a.name < b.name
		end
		return a.span > b.span
	end)
	for _, thing in order do
		for _ = 1, thing.count do
			for _ = 1, 24 do
				local edge = thing.span / 2 + 1.2
				if edge * 2 >= math.min(wide, deep) then
					break
				end
				local x, z, turn = 0, 0, 0
				if thing.near == "wall" then
					local side = 1 + math.floor(roll() * 4)
					local along = roll()
					x = if side == 1 then wide - edge elseif side == 3 then edge else edge + along * (wide - 2 * edge)
					z = if side == 2 then deep - edge elseif side == 4 then edge else edge + along * (deep - 2 * edge)
					-- Front is -z: it looks into the room.
					turn = if side == 1 then 90 elseif side == 2 then 0 elseif side == 3 then -90 else 180
				elseif thing.near == "corner" then
					local right, far = roll() < 0.5, roll() < 0.5
					x, z = if right then wide - edge else edge, if far then deep - edge else edge
					turn = if far then (if right then 45 else -45) else (if right then 135 else -135)
				else
					x = edge + (0.15 + roll() * 0.7) * (wide - 2 * edge)
					z = edge + (0.15 + roll() * 0.7) * (deep - 2 * edge)
					turn = math.floor(roll() * 8) * 45
				end
				if fits(x, z, thing.span) then
					table.insert(out, { name = thing.name, x = x, z = z, turn = turn, span = thing.span })
					if open(out, doors, wide, deep) then
						break
					end
					table.remove(out)
				end
			end
		end
	end
	return out
end
return M
