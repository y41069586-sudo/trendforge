--!strict
-- How testers find a way on foot through a map drawn by hand: over floors and
-- stairs, around walls and counters, through doors. The map is cut into columns of
-- two studs, each knows where something solid stands. A place nobody can walk to is
-- a mistake of the map, not of the tester.
local cell, tall, step, drop, body = 2, 5, 2.3, 5, 0.9
return function(world: any, r: any)
	local feet = {}
	local grid: { [number]: { { number } } }? = nil
	local function key(x: number, z: number): number
		return (x + 4096) * 8192 + z + 4096
	end
	local function build()
		local out: { [number]: { { number } } } = {}
		local function add(part: any)
			local frame, size = part.CFrame, part.Size
			local a, b, c = frame.RightVector, frame.UpVector, frame.LookVector
			local axes = { { a.X, a.Y, a.Z, size.X / 2 }, { b.X, b.Y, b.Z, size.Y / 2 }, { c.X, c.Y, c.Z, size.Z / 2 } }
			local at = frame.Position
			local wide, deep = 0, 0
			for _, e in axes do
				-- As wide as whoever walks past it.
				if math.abs(e[2]) < 0.75 then
					e[4] += body
				end
				wide += math.abs(e[1]) * e[4]
				deep += math.abs(e[3]) * e[4]
			end
			if wide > 700 or deep > 700 then
				wide, deep = math.min(wide, 900), math.min(deep, 900)
			end
			for x = math.ceil((at.X - wide) / cell), math.floor((at.X + wide) / cell) do
				for z = math.ceil((at.Z - deep) / cell), math.floor((at.Z + deep) / cell) do
					local dx, dz = x * cell - at.X, z * cell - at.Z
					local lo, hi = -math.huge, math.huge
					for _, e in axes do
						local o = dx * e[1] + dz * e[3]
						if math.abs(e[2]) < 1e-4 then
							if math.abs(o) > e[4] then
								lo, hi = 1, 0
								break
							end
						else
							local p, q = (-e[4] - o) / e[2], (e[4] - o) / e[2]
							lo, hi = math.max(lo, math.min(p, q)), math.min(hi, math.max(p, q))
						end
					end
					if lo < hi then
						local k = key(x, z)
						local column = out[k]
						if not column then
							column = {}
							out[k] = column
						end
						table.insert(column, { at.Y + lo, at.Y + hi })
					end
				end
			end
		end
		for _, part in world.workspace:GetDescendants() do
			if part:IsA("BasePart") and part.CanCollide and part.Size.Y < 400 then
				add(part)
			end
		end
		-- What is left are the tops somebody fits onto.
		for k, column in out do
			table.sort(column, function(a, b)
				return a[1] < b[1]
			end)
			local tops, high = {}, nil :: number?
			for _, row in column do
				if high and row[1] - high >= tall then
					table.insert(tops, high)
				end
				high = math.max(high or -1e9, row[2])
			end
			table.insert(tops, high :: number)
			out[k] = tops
		end
		grid = out
	end
	-- The floor under somebody, or the closest one that can be stood on.
	local function stand(at: any, reach: number): (number?, number?, number?)
		local bx, bz, by, least = nil, nil, nil, math.huge
		local cx, cz = math.round(at.X / cell), math.round(at.Z / cell)
		for x = cx - reach, cx + reach do
			for z = cz - reach, cz + reach do
				for _, y in (grid :: any)[key(x, z)] or {} do
					local up = at.Y - y
					if up > -2.5 and up < 9 then
						local far = (x * cell - at.X) ^ 2 + (z * cell - at.Z) ^ 2 + math.abs(up - 3) * 2
						if far < least then
							bx, bz, by, least = x, z, y, far
						end
					end
				end
			end
		end
		return bx, bz, by
	end
	local function on(x: number, z: number, y: number): number?
		local best, least = nil, math.huge
		for _, top in (grid :: any)[key(x, z)] or {} do
			local up = top - y
			if up <= step and up >= -drop and math.abs(up) < least then
				best, least = top, math.abs(up)
			end
		end
		return best
	end
	local function straight(a: any, b: any): boolean
		local far = math.sqrt((b.X - a.X) ^ 2 + (b.Z - a.Z) ^ 2)
		local n = math.ceil(far)
		local y = a.Y - 3
		for i = 1, n do
			local x, z = a.X + (b.X - a.X) * i / n, a.Z + (b.Z - a.Z) * i / n
			local top = on(math.round(x / cell), math.round(z / cell), y)
			if not top or math.abs(top - (a.Y - 3 + (b.Y - a.Y) * i / n)) > 0.8 then
				return false
			end
			y = top
		end
		return true
	end
	-- Every height somebody can stand on at one place.
	function feet.tops(x: number, z: number): { number }
		if not grid then
			build()
		end
		return (grid :: any)[key(math.round(x / cell), math.round(z / cell))] or {}
	end
	-- Forgets the map, for whoever moved something big.
	function feet.fresh()
		grid = nil
	end
	-- Corners of the way three studs above the floor, or nil and how far one gets.
	function feet.way(from: any, to: any, reach: number?): ({ any }?, any?)
		if not grid then
			build()
		end
		local sx, sz, sy = stand(from, 3)
		if not sx or not sz or not sy then
			return nil, from
		end
		local near = reach or 4
		local open: { any } = {}
		local function push(node: any)
			local i = #open + 1
			open[i] = node
			while i > 1 do
				local up = i // 2
				if open[up].f <= open[i].f then
					break
				end
				open[up], open[i] = open[i], open[up]
				i = up
			end
		end
		local function pop(): any
			local first, last = open[1], table.remove(open) :: any
			if #open > 0 then
				open[1] = last
				local i = 1
				while true do
					local a = i * 2
					if a > #open then
						break
					end
					if a < #open and open[a + 1].f < open[a].f then
						a += 1
					end
					if open[i].f <= open[a].f then
						break
					end
					open[i], open[a] = open[a], open[i]
					i = a
				end
			end
			return first
		end
		local function left(x: number, y: number, z: number): number
			return math.sqrt((x * cell - to.X) ^ 2 + (z * cell - to.Z) ^ 2 + ((y + 3 - to.Y) * 1.5) ^ 2)
		end
		local cost: { [number]: number } = {}
		local function id(x: number, y: number, z: number): number
			return key(x, z) * 512 + math.round(y + 200) % 512
		end
		push({ x = sx, z = sz, y = sy, g = 0, f = left(sx, sy, sz) })
		cost[id(sx, sy, sz)] = 0
		local closest, gap, seen = nil :: any, math.huge, 0
		local goal: any = nil
		while #open > 0 and seen < 60000 do
			local n = pop()
			if n.g > (cost[id(n.x, n.y, n.z)] or 0) + 1e-6 then
				continue
			end
			seen += 1
			local rest = math.sqrt((n.x * cell - to.X) ^ 2 + (n.z * cell - to.Z) ^ 2)
			if rest <= near and math.abs(n.y + 3 - to.Y) < 6 then
				goal = n
				break
			end
			if left(n.x, n.y, n.z) < gap then
				closest, gap = n, left(n.x, n.y, n.z)
			end
			for dx = -1, 1 do
				for dz = -1, 1 do
					if dx == 0 and dz == 0 then
						continue
					end
					local y = on(n.x + dx, n.z + dz, n.y)
					if not y or dx ~= 0 and dz ~= 0 and not (on(n.x + dx, n.z, n.y) and on(n.x, n.z + dz, n.y)) then
						continue
					end
					local g = n.g + math.sqrt(dx * dx + dz * dz) * cell
					local k = id(n.x + dx, y, n.z + dz)
					if g < (cost[k] or math.huge) then
						cost[k] = g
						push({ x = n.x + dx, z = n.z + dz, y = y, g = g, f = g + left(n.x + dx, y, n.z + dz), from = n })
					end
				end
			end
		end
		local function point(n: any): any
			return r.Vector3.new(n.x * cell, n.y + 3, n.z * cell)
		end
		if not goal then
			return nil, if closest then point(closest) else from
		end
		local back = {}
		while goal do
			table.insert(back, 1, point(goal))
			goal = goal.from
		end
		-- Straight on wherever nothing is in between.
		local out, i = {}, 1
		while i < #back do
			local j = i + 1
			while j < #back and j - i < 40 and straight(back[i], back[j + 1]) do
				j += 1
			end
			table.insert(out, back[j])
			i = j
		end
		return out, nil
	end
	return feet
end
