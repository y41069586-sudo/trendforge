--!strict
-- What lies on the way of a vehicle that stands still. Pure numbers.
local M = {}
M.long = 700
export type Leg = {
	from: number, ground: string, material: string, sky: string, haze: number, clock: number,
	models: { string }, each: number, clouds: number, storm: boolean,
}
export type Strip = { name: string, kind: string, at: number, length: number, width: number }
-- Repeatable numbers, so everybody on board sees the same land.
function M.dice(seed: number): () -> number
	local v = (seed * 7919 + 104729) % 2147483647
	return function()
		v = (v * 48271) % 2147483647
		return v / 2147483647
	end
end
function M.leg(legs: { Leg }, share: number): number
	local best = 1
	for i, l in legs do
		if share >= l.from and l.from >= legs[best].from then
			best = i
		end
	end
	return best
end
-- Which pieces of the way exist: a little behind, the rest ahead.
function M.near(x: number, count: number): (number, number)
	local here = math.floor(x / M.long)
	return here - 1, here - 2 + count
end
-- How far left and right nothing may stand between two points of the way.
function M.clear(strips: { Strip }, from: number, to: number): number
	local wide = 34
	for _, s in strips do
		if to > s.at - 900 and from < s.at + s.length + 300 then
			wide = math.max(wide, s.width / 2 + 26)
		end
	end
	return wide
end
export type Thing = { x: number, side: number, y: number, turn: number, scale: number, pick: number }
-- Things on one piece: close ones small, far ones large, none in the way.
function M.things(index: number, leg: Leg, strips: { Strip }): { Thing }
	local out: { Thing } = {}
	if #leg.models == 0 then
		return out
	end
	local roll = M.dice(index * 31 + 7)
	local from = index * M.long
	local free = M.clear(strips, from, from + M.long)
	for i = 1, leg.each do
		local far = roll() ^ 1.7
		table.insert(out, {
			x = from + (i - 0.3 - 0.4 * roll()) / leg.each * M.long,
			side = (if i % 2 == 0 then 1 else -1) * (free + 14 + far * 820),
			y = 0,
			turn = roll() * 360,
			scale = 0.9 + 0.5 * roll() + far * 2.2,
			pick = (i + index) % #leg.models + 1,
		})
	end
	return out
end
function M.clouds(index: number, leg: Leg): { Thing }
	local out: { Thing } = {}
	local roll = M.dice(index * 53 + 11)
	for i = 1, leg.clouds do
		table.insert(out, {
			x = (index + roll()) * M.long,
			side = (if i % 2 == 0 then 1 else -1) * (70 + roll() * 760),
			y = 130 + roll() * 330,
			turn = roll() * 40 - 20,
			scale = 0.8 + roll() * 1.6,
			pick = i % 3 + 1,
		})
	end
	return out
end
-- The part of a strip that lies on one piece, nil without any.
function M.part(s: Strip, index: number): (number?, number?)
	local a, b = math.max(s.at, index * M.long), math.min(s.at + s.length, (index + 1) * M.long)
	if b - a < 1 then
		return nil, nil
	end
	return a, b
end
return M
