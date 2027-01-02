--!strict
local M = {}
M.signs = "0123456789abcdefghijklmnopqrstuv"
export type Grid = { { string } }
--- How many rows a board has, so that its fields are about as high as wide.
function M.rows(cells: number, wide: number, high: number): number
	return math.clamp(math.floor(cells * high / wide + 0.5), 1, 48)
end
function M.grid(cells: number, rows: number, from: { string }?): Grid
	local out: Grid = {}
	for y = 1, rows do
		local line = {}
		for x = 1, cells do
			local sign = if from and from[y] then string.sub(from[y], x, x) else "."
			line[x] = if sign ~= "" and string.find(M.signs, sign, 1, true) then sign else "."
		end
		out[y] = line
	end
	return out
end
function M.texts(grid: Grid): { string }
	local out = {}
	for y, line in grid do
		out[y] = table.concat(line)
	end
	return out
end
--- The fields from one point to another, without gaps.
function M.line(a: Vector2, b: Vector2): { Vector2 }
	local n = math.max(1, math.ceil(math.max(math.abs(b.X - a.X), math.abs(b.Y - a.Y))))
	local out = {}
	for i = 0, n do
		local at = a:Lerp(b, i / n)
		table.insert(out, Vector2.new(math.floor(at.X + 0.5), math.floor(at.Y + 0.5)))
	end
	return out
end
--- Draws along points with a brush. Calls changed(x, y, before) for every field that is another one now.
function M.paint(grid: Grid, points: { Vector2 }, size: number, sign: string, changed: (number, number, string) -> ())
	local low, high = -math.floor((size - 1) / 2), math.floor(size / 2)
	for _, at in points do
		for y = at.Y + low, at.Y + high do
			local line = grid[y]
			for x = at.X + low, if line then at.X + high else at.X + low - 1 do
				local was = line[x]
				if was and was ~= sign then
					line[x] = sign
					changed(x, y, was)
				end
			end
		end
	end
end
--- Points as a text and back. A text that is none gives nil.
function M.pack(points: { Vector2 }): string
	local out = {}
	for i, at in points do
		out[i] = `{at.X},{at.Y}`
	end
	return table.concat(out, ";")
end
function M.unpack(text: string): { Vector2 }?
	local out = {}
	for part in string.gmatch(text, "[^;]+") do
		local x, y = string.match(part, "^(%-?%d+),(%-?%d+)$")
		local a, b = tonumber(x), tonumber(y)
		if not a or not b or math.abs(a) > 60 or math.abs(b) > 60 or #out >= 40 then
			return nil
		end
		table.insert(out, Vector2.new(a, b))
	end
	return if #out > 0 then out else nil
end
--- Share of a template that is right. Paint beside it counts against it.
function M.match(grid: Grid, template: { string }): number
	local all, good = 0, 0
	for y, line in grid do
		for x, sign in line do
			local want = if template[y] then string.sub(template[y], x, x) else "."
			if want ~= "." and want ~= "" then
				all += 1
				good += if sign == want then 1 else 0
			elseif sign ~= "." then
				all += 1
			end
		end
	end
	return if all == 0 then 0 else good / all
end
return M
