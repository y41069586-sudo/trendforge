--!strict
-- Reads the land a map brings along and turns it into voxels of four studs.
local M = {}
M.size = 4
local letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-"
local index: { [number]: number } = {}
for i = 1, #letters do
	index[letters:byte(i) :: number] = i - 1
end
export type Field = { x: number, z: number, cell: number, columns: number, rows: number, heights: { number }, stuff: { number } }

function M.read(x: number, z: number, cell: number, columns: number, rows: number, heights: string, stuff: string): Field
	assert(#heights == columns * rows * 2 and #stuff == columns * rows, "The land does not fit its grid")
	local high, what = table.create(columns * rows, 0), table.create(columns * rows, 0)
	for i = 1, columns * rows do
		local a, b = heights:byte(i * 2 - 1), heights:byte(i * 2)
		high[i] = (index[a :: number] * 72 + (b :: number) - 48) / 8 - 64
		what[i] = index[stuff:byte(i) :: number]
	end
	return { x = x, z = z, cell = cell, columns = columns, rows = rows, heights = high, stuff = what }
end

-- Height of the ground at a place, the same line the builder used.
function M.height(f: Field, x: number, z: number): number
	local u = math.clamp((x - f.x) / f.cell, 0, f.columns - 1)
	local v = math.clamp((z - f.z) / f.cell, 0, f.rows - 1)
	local i, k = math.min(math.floor(u), f.columns - 2), math.min(math.floor(v), f.rows - 2)
	local at, a, b = k * f.columns + i + 1, u - i, v - k
	local h: { number } = f.heights
	local near = h[at] + (h[at + 1] - h[at]) * a
	local far = h[at + f.columns] + (h[at + f.columns + 1] - h[at + f.columns]) * a
	return near + (far - near) * b
end

function M.stuffAt(f: Field, x: number, z: number): number
	local i = math.clamp(math.floor((x - f.x) / f.cell + 0.5), 0, f.columns - 1)
	local k = math.clamp(math.floor((z - f.z) / f.cell + 0.5), 0, f.rows - 1)
	return f.stuff[k * f.columns + i + 1]
end

-- How full a voxel is whose floor lies at `floor`, 0 to 1.
function M.full(height: number, floor: number): number
	return math.clamp((height - floor) / M.size, 0, 1)
end

export type Block = { x: number, y: number, z: number, nx: number, ny: number, nz: number, solid: { { { number } } }, liquid: { { { number } } }, stuff: { { { number } } } }
-- One piece of land, `wide` voxels a side at most. `water` is the level of the sea.
-- Below the lowest ground two voxels are enough, nobody gets there.
function M.block(f: Field, x0: number, z0: number, wide: number, water: number): Block?
	local s = M.size
	local nx = math.min(wide, (f.x + (f.columns - 1) * f.cell - x0) // s)
	local nz = math.min(wide, (f.z + (f.rows - 1) * f.cell - z0) // s)
	if nx < 1 or nz < 1 then
		return nil
	end
	local tops: { { number } } = {}
	local low: number, high: number = math.huge, -math.huge
	for i = 1, nx do
		local line: { number } = table.create(nz, 0)
		for k = 1, nz do
			local h = M.height(f, x0 + (i - 0.5) * s, z0 + (k - 0.5) * s)
			line[k] = h
			low = math.min(low, h)
			high = math.max(high, h)
		end
		tops[i] = line
	end
	local from: number = (math.floor(low / s) - 2) * s
	local to: number = math.ceil((if low < water then math.max(high, water) else high) / s) * s + s
	local ny = (to - from) // s
	local solid: { { { number } } }, liquid: { { { number } } }, stuff: { { { number } } } = {}, {}, {}
	for i = 1, nx do
		local si: { { number } }, li: { { number } }, ti: { { number } } = {}, {}, {}
		for j = 1, ny do
			local floor = from + (j - 1) * s
			local sj, lj, tj = table.create(nz, 0), table.create(nz, 0), table.create(nz, 0)
			for k = 1, nz do
				local h = tops[i][k]
				local full = M.full(h, floor)
				sj[k] = full
				-- Solid ground holds no water, half a voxel of ground takes the rest.
				lj[k] = if full < 0.995 then M.full(water, floor) else 0
				tj[k] = M.stuffAt(f, x0 + (i - 0.5) * s, z0 + (k - 0.5) * s)
			end
			si[j], li[j], ti[j] = sj, lj, tj
		end
		solid[i], liquid[i], stuff[i] = si, li, ti
	end
	return { x = x0, y = from, z = z0, nx = nx, ny = ny, nz = nz, solid = solid, liquid = liquid, stuff = stuff }
end

-- "Grass:5f9f4a,Rock:7a7f86" as pairs.
function M.materials(text: string): { { name: string, r: number, g: number, b: number } }
	local out = {}
	for name, r, g, b in text:gmatch("(%a+):(%x%x)(%x%x)(%x%x)") do
		table.insert(out, { name = name, r = tonumber(r, 16) :: number, g = tonumber(g, 16) :: number, b = tonumber(b, 16) :: number })
	end
	return out
end
return M
