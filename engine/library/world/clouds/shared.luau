--!strict
-- Where the clouds of a sky stand. Pure numbers, tested with Lune.
export type Bank = { models: { string }, from: number, to: number, much: number, small: number, large: number, near: number, reach: number }
export type Cloud = { bank: number, model: number, x: number, y: number, z: number, scale: number, turn: number, wide: number }
local M = {}
local function dice(seed: number): () -> number
	local n = seed % 2147483647 + 1
	return function()
		n = (n * 48271) % 2147483647
		return n / 2147483647
	end
end
-- How many each bank gets out of all: wide full banks more than thin ones.
function M.shares(banks: { Bank }, most: number): { number }
	local all = 0
	for _, b in banks do
		all += b.much
	end
	local out = {}
	for i, b in banks do
		out[i] = math.max(3, math.floor(most * b.much / math.max(all, 1) + 0.5))
	end
	return out
end
-- One tile of sky, twice its reach wide, that repeats without a seam. Clouds come in
-- families: a large one, smaller ones beside it, then air. Evenly thrown dots would
-- look like a pattern, wholly random ones like leftovers.
function M.fill(banks: { Bank }, most: number, seed: number, models: { number }): { Cloud }
	local out: { Cloud } = {}
	for i, many in M.shares(banks, most) do
		local b = banks[i]
		local roll = dice(seed * 7919 + i * 104729)
		for _ = 1, 5 do
			roll()
		end
		local size = b.reach * 2
		local families = math.max(1, math.ceil(many / 3))
		local side = math.ceil(math.sqrt(families))
		local cell = size / side
		local spots = {}
		for c = 0, side * side - 1 do
			table.insert(spots, c)
		end
		for c = #spots, 2, -1 do
			local k = math.floor(roll() * c) + 1
			spots[c], spots[k] = spots[k], spots[c]
		end
		local left = many
		for f = 1, families do
			local c = spots[f]
			local x, z = (c % side + 0.15 + roll() * 0.7) * cell, (c // side + 0.15 + roll() * 0.7) * cell
			local y = b.from + (b.to - b.from) * roll()
			local turn = roll() * 360
			for k = 1, math.min(3, left) do
				local big = if k == 1 then 0.6 + 0.4 * roll() else 0.35 * roll()
				local scale = b.small + (b.large - b.small) * big
				local off = if k == 1 then 0 else cell * (0.2 + 0.14 * roll())
				local way = turn + (k - 2) * 150 + roll() * 60
				table.insert(out, {
					bank = i,
					model = math.floor(roll() * (models[i] or 1)) % (models[i] or 1) + 1,
					x = (x + math.cos(math.rad(way)) * off) % size,
					y = math.clamp(y + (if k == 1 then 0 else (roll() - 0.5) * (b.to - b.from) * 0.4), b.from, b.to),
					z = (z + math.sin(math.rad(way)) * off) % size,
					scale = scale,
					-- They all lean the way of the wind, a little apart.
					turn = (roll() - 0.5) * 70 + (if roll() > 0.5 then 180 else 0),
					wide = size,
				})
			end
			left -= math.min(3, left)
		end
	end
	return out
end
-- The copy of a cloud that is nearest to whoever looks, after `t` seconds of wind.
function M.where(c: Cloud, wind: { number }, t: number, x: number, z: number): (number, number)
	local half = c.wide / 2
	local dx = (c.x + wind[1] * t - x + half) % c.wide - half
	local dz = (c.z + wind[2] * t - z + half) % c.wide - half
	return x + dx, z + dz
end
-- How much of it is there, 0 to 1: it grows out of the haze and keeps off the start.
function M.shown(b: Bank, away: number, home: number): number
	local far = math.clamp((b.reach - away) / (b.reach * 0.14), 0, 1)
	local free = if b.near <= 0 then 1 else math.clamp((home - b.near) / 80, 0, 1)
	return math.min(far, free)
end
-- How deep a point lies in a cloud, 0 at its skin, 1 in its middle.
function M.depth(x: number, y: number, z: number, half: Vector3): number
	return math.clamp((1 - math.sqrt((x / half.X) ^ 2 + (y / half.Y) ^ 2 + (z / half.Z) ^ 2)) * 2.2, 0, 1)
end
return M
