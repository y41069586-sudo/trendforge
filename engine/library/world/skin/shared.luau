--!strict
--!native
-- Melts the parts of a model into one smooth surface with soft color changes.
-- Pure numbers, so the preview and the game show the same shape.
local M = {}
export type Piece = {
	form: string,
	at: { number },
	size: { number },
	color: string,
	material: string,
	tilt: { number }?,
}
export type Skin = { at: { number }, normal: { number }, color: { number }, faces: { number }, left: { number }, cell: number }
local sqrt, abs, max, min, exp, floor = math.sqrt, math.abs, math.max, math.min, math.exp, math.floor

-- Eyes, lights, glass and metal keep their own surface.
local own = { Neon = true, Glass = true, Metal = true, ForceField = true, DiamondPlate = true }
local function hard(p: Piece): boolean
	return own[p.material] or p.color == "ffffff" or p.color == "14181f"
end
-- Whatever fills most of the picture gets its surface first: a plane at the end
-- of the hall comes before a suitcase on the floor. The smallest number wins.
function M.turn(far: number, reach: number): number
	return max(far - reach, 1) / max(reach, 1)
end
-- What melts: everything round with a body. Wings, patches, brows, crowns and
-- whatever holds an eye stay crisp, and so does everything built from blocks.
function M.soft(pieces: { Piece }): { boolean }
	local whole = 0
	for _, p in pieces do
		whole = max(whole, p.at[2] + p.size[2] / 2)
	end
	local out = {}
	local balls, posts = 0, 0
	for i, p in pieces do
		local big, thin = max(p.size[1], p.size[2], p.size[3]), min(p.size[1], p.size[2], p.size[3])
		local ball = p.form == "ball" or p.form == "egg"
		local soft = (ball or p.form:sub(1, 5) == "round") and not hard(p) and thin > whole * 0.075 and thin > big * 0.38 and big > whole * 0.13
		if soft and big < whole * 0.36 then
			for _, q in pieces do
				if hard(q) then
					local far = sqrt((p.at[1] - q.at[1]) ^ 2 + (p.at[2] - q.at[2]) ^ 2 + (p.at[3] - q.at[3]) ^ 2)
					if far < big * 0.6 then
						soft = false
						break
					end
				end
			end
		end
		out[i] = soft
		if soft then
			balls += if ball then 1 else 0
			posts += if ball then 0 else 1
		end
	end
	if posts > balls or balls + posts < 2 then
		-- Pillars and machines are not bodies.
		return table.create(#pieces, false)
	end
	return out
end
type Solid = {
	x: number, y: number, z: number,
	a: number, b: number, c: number,
	m: { number },
	kind: number,
	k: number,
	reach: number,
	r: number, g: number, bl: number,
	round: number,
}
local function rotation(tilt: { number }?): { number }
	if not tilt then
		return { 1, 0, 0, 0, 1, 0, 0, 0, 1 }
	end
	local cx, sx = math.cos(math.rad(tilt[1])), math.sin(math.rad(tilt[1]))
	local cy, sy = math.cos(math.rad(tilt[2])), math.sin(math.rad(tilt[2]))
	local cz, sz = math.cos(math.rad(tilt[3])), math.sin(math.rad(tilt[3]))
	-- Y, then X, then Z, as CFrame.fromEulerAnglesYXZ turns.
	return {
		cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx,
		cx * sz, cx * cz, -sx,
		-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx,
	}
end
local function solid(p: Piece): Solid
	local a, b, c = p.size[1] / 2, p.size[2] / 2, p.size[3] / 2
	local kind = if p.form == "ball" or p.form == "egg" then 1
		elseif p.form == "round" then 2
		elseif p.form == "roundX" then 3
		elseif p.form == "roundZ" then 4
		else 5
	local thin = min(a, b, c)
	return {
		x = p.at[1], y = p.at[2], z = p.at[3],
		a = a, b = b, c = c,
		m = rotation(p.tilt),
		kind = kind,
		k = thin * 0.55,
		reach = sqrt(a * a + b * b + c * c),
		r = tonumber(p.color:sub(1, 2), 16) :: number / 255,
		g = tonumber(p.color:sub(3, 4), 16) :: number / 255,
		bl = tonumber(p.color:sub(5, 6), 16) :: number / 255,
		round = thin * 0.45,
	}
end
local function disc(u: number, v: number, along: number, r: number, h: number, round: number): number
	local q, w = sqrt(u * u + v * v) - r + round, abs(along) - h + round
	return min(max(q, w), 0) + sqrt(max(q, 0) ^ 2 + max(w, 0) ^ 2) - round
end
local function distance(s: Solid, px: number, py: number, pz: number): number
	local dx, dy, dz = px - s.x, py - s.y, pz - s.z
	local m = s.m
	local x = m[1] * dx + m[4] * dy + m[7] * dz
	local y = m[2] * dx + m[5] * dy + m[8] * dz
	local z = m[3] * dx + m[6] * dy + m[9] * dz
	local a, b, c, kind = s.a, s.b, s.c, s.kind
	if kind == 1 then
		local k0 = sqrt((x / a) ^ 2 + (y / b) ^ 2 + (z / c) ^ 2)
		local k1 = sqrt((x / a / a) ^ 2 + (y / b / b) ^ 2 + (z / c / c) ^ 2)
		return if k1 < 1e-6 then -min(a, b, c) else k0 * (k0 - 1) / k1
	elseif kind == 2 then
		return disc(x, z, y, min(a, c), b, s.round)
	elseif kind == 3 then
		return disc(y, z, x, min(b, c), a, s.round)
	elseif kind == 4 then
		return disc(x, y, z, min(a, b), c, s.round)
	end
	local r = s.round
	local qx, qy, qz = abs(x) - a + r, abs(y) - b + r, abs(z) - c + r
	return min(max(qx, qy, qz), 0) + sqrt(max(qx, 0) ^ 2 + max(qy, 0) ^ 2 + max(qz, 0) ^ 2) - r
end

-- `detail` is the number of cells along the longest side. `rest` may yield.
function M.melt(pieces: { Piece }, detail: number, rest: (() -> ())?, known: { boolean }?): Skin?
	local lo, hi = { math.huge, math.huge, math.huge }, { -math.huge, -math.huge, -math.huge }
	local soft = known or M.soft(pieces)
	local solids: { Solid }, left = {}, {}
	for i, p in pieces do
		if soft[i] then
			local s = solid(p)
			table.insert(solids, s)
			for axis, v in { s.x, s.y, s.z } do
				lo[axis], hi[axis] = min(lo[axis], v - s.reach), max(hi[axis], v + s.reach)
			end
		else
			table.insert(left, i)
		end
	end
	if #solids < 2 then
		return nil
	end
	local cell = max(hi[1] - lo[1], hi[2] - lo[2], hi[3] - lo[3]) / detail
	local nx = floor((hi[1] - lo[1]) / cell) + 4
	local ny = floor((hi[2] - lo[2]) / cell) + 4
	local nz = floor((hi[3] - lo[3]) / cell) + 4
	local ox, oy, oz = lo[1] - cell * 1.5, lo[2] - cell * 1.5, lo[3] - cell * 1.5
	local far = 1e3
	local field = table.create(nx * ny * nz, far)
	-- Only cells close to a part are measured.
	for n, s in solids do
		local pad = s.reach + cell * 2 + s.k
		local x0, x1 = max(0, floor((s.x - pad - ox) / cell)), min(nx - 1, floor((s.x + pad - ox) / cell) + 1)
		local y0, y1 = max(0, floor((s.y - pad - oy) / cell)), min(ny - 1, floor((s.y + pad - oy) / cell) + 1)
		local z0, z1 = max(0, floor((s.z - pad - oz) / cell)), min(nz - 1, floor((s.z + pad - oz) / cell) + 1)
		local k = max(s.k, cell * 0.5)
		for iz = z0, z1 do
			for iy = y0, y1 do
				local at = (iz * ny + iy) * nx + 1
				for ix = x0, x1 do
					local d = distance(s, ox + ix * cell, oy + iy * cell, oz + iz * cell)
					local old = field[at + ix]
					local h = max(k - abs(old - d), 0) / k
					field[at + ix] = min(old, d) - h * h * k * 0.25
				end
			end
		end
		if rest and n % 4 == 0 then
			rest()
		end
	end
	local out: Skin = { at = {}, normal = {}, color = {}, faces = {}, left = left, cell = cell }
	local index = table.create(nx * ny * nz, 0)
	local count = 0
	local function all(x: number, y: number, z: number): number
		local v = far
		for _, s in solids do
			local d = distance(s, x, y, z)
			local k = max(s.k, cell * 0.5)
			local h = max(k - abs(v - d), 0) / k
			v = min(v, d) - h * h * k * 0.25
		end
		return v
	end
	for iz = 0, nz - 2 do
		for iy = 0, ny - 2 do
			for ix = 0, nx - 2 do
				local base = (iz * ny + iy) * nx + ix + 1
				local v = {
					field[base], field[base + 1], field[base + nx], field[base + nx + 1],
					field[base + nx * ny], field[base + nx * ny + 1], field[base + nx * ny + nx], field[base + nx * ny + nx + 1],
				}
				local inside = 0
				for i = 1, 8 do
					if v[i] < 0 then
						inside += 1
					end
				end
				if inside == 0 or inside == 8 then
					continue
				end
				-- The point of a cell is the middle of its edge crossings.
				local sx, sy, sz, n = 0, 0, 0, 0
				for i = 0, 7 do
					for axis = 0, 2 do
						local bit = bit32.lshift(1, axis)
						if bit32.band(i, bit) == 0 then
							local p, q = v[i + 1], v[i + bit + 1]
							if (p < 0) ~= (q < 0) then
								local t = p / (p - q)
								sx += bit32.band(i, 1) + (if axis == 0 then t else 0)
								sy += bit32.band(i, 2) / 2 + (if axis == 1 then t else 0)
								sz += bit32.band(i, 4) / 4 + (if axis == 2 then t else 0)
								n += 1
							end
						end
					end
				end
				local x, y, z = ox + (ix + sx / n) * cell, oy + (iy + sy / n) * cell, oz + (iz + sz / n) * cell
				local e = cell * 0.35
				local gx = all(x + e, y, z) - all(x - e, y, z)
				local gy = all(x, y + e, z) - all(x, y - e, z)
				local gz = all(x, y, z + e) - all(x, y, z - e)
				local len = max(1e-6, sqrt(gx * gx + gy * gy + gz * gz))
				gx, gy, gz = gx / len, gy / len, gz / len
				-- One step onto the exact surface keeps thin wings straight.
				local off = math.clamp(all(x, y, z), -cell, cell)
				x, y, z = x - gx * off, y - gy * off, z - gz * off
				local r, g, b, total = 0, 0, 0, 0
				for _, s in solids do
					local w = exp(-distance(s, x, y, z) / (cell * 0.22))
					r, g, b, total = r + s.r * w, g + s.g * w, b + s.bl * w, total + w
				end
				count += 1
				index[base] = count
				table.insert(out.at, x)
				table.insert(out.at, y)
				table.insert(out.at, z)
				table.insert(out.normal, gx)
				table.insert(out.normal, gy)
				table.insert(out.normal, gz)
				table.insert(out.color, r / total)
				table.insert(out.color, g / total)
				table.insert(out.color, b / total)
			end
		end
		if rest then
			rest()
		end
	end
	local step = { 1, nx, nx * ny }
	for iz = 1, nz - 2 do
		for iy = 1, ny - 2 do
			for ix = 1, nx - 2 do
				local base = (iz * ny + iy) * nx + ix + 1
				local here = field[base] < 0
				for axis = 1, 3 do
					if here ~= (field[base + step[axis]] < 0) then
						local u, w = step[axis % 3 + 1], step[(axis + 1) % 3 + 1]
						local a, b, c, d = index[base - u - w], index[base - w], index[base], index[base - u]
						if a > 0 and b > 0 and c > 0 and d > 0 then
							if here then
								a, c = c, a
								b, d = d, b
								a, b, c, d = c, d, a, b
							else
								b, d = d, b
							end
							table.insert(out.faces, a)
							table.insert(out.faces, b)
							table.insert(out.faces, c)
							table.insert(out.faces, d)
						end
					end
				end
			end
		end
	end
	return out
end
return M
