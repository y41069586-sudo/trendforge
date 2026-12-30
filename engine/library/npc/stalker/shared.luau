--!strict
-- What somebody notices who looks for players: eyes in front, ears all around.
local M = {}
-- How far it sees somebody. Light and speed give away, crouching in the dark hides.
function M.reach(sight: number, lit: boolean, torch: boolean, crouch: boolean, fast: boolean): number
	local share = if torch then 1.15 elseif lit then 1 else 0.62
	if crouch then
		share *= 0.6
	elseif fast then
		share *= 1.2
	end
	return sight * share
end
-- Grows while somebody is in view, quicker when close, and fades again slowly.
-- At 1 it is sure. Nobody is found in the blink of an eye, unless they touch.
function M.notice(sure: number, dt: number, far: number, reach: number, ahead: number): number
	if far > reach or (ahead < 0.25 and far > 7) then
		return math.max(0, sure - dt * 0.35)
	end
	local near = 1 - far / reach
	return math.min(1, sure + dt * (0.55 + 3.4 * near * near) * (if ahead > 0.6 then 1 else 0.6))
end
function M.hears(far: number, loud: number): boolean
	return far <= loud
end
-- A chase is close and never hopeless: it hurries when it falls behind and eases
-- off right behind somebody.
function M.pace(run: number, gap: number): number
	if gap > 34 then
		return run * 1.3
	elseif gap > 18 then
		return run * 1.08
	elseif gap < 8 then
		return run * 0.96
	end
	return run
end
-- "0 . 4 7 -" becomes notes per beat. A dot holds, a dash is silence.
function M.tune(text: string): { any }
	local out: { any } = {}
	for word in text:gmatch("%S+") do
		table.insert(out, tonumber(word) or false)
	end
	return out
end
-- How strong danger feels at a distance: 0 to 1.
function M.dread(far: number, state: string, sure: number): number
	local base = math.clamp(1 - far / 55, 0, 1)
	if state == "hunt" or state == "warn" then
		return math.max(0.45, 0.4 + 0.6 * base)
	elseif state == "away" then
		return 0
	end
	return math.max(base * 0.55, sure * 0.8)
end
-- Hiding helps nobody who is watched while doing it: seen a moment ago, and near.
function M.slipped(since: number, far: number): boolean
	return since < 0.9 and far < 26
end
export type Lesson = { after: number, what: string, text: string }
-- What it has learned after coming in vain so often, and what is new since `before`.
function M.learned(lessons: { Lesson }, before: number, now: number): ({ [string]: boolean }, { Lesson })
	local knows: { [string]: boolean }, new = {}, {}
	for _, l in lessons do
		if l.after <= now then
			knows[l.what] = true
			if l.after > before then
				table.insert(new, l)
			end
		end
	end
	return knows, new
end
-- What a ring of keys, a chain or bells give at one step: half tones, how loud and
-- after how many seconds. Never twice the same.
function M.rings(kind: string, chance: () -> number): { { tone: number, loud: number, after: number } }
	local kinds: { [string]: { low: number, wide: number, many: number, long: number } } = {
		keys = { low = 26, wide = 11, many = 4, long = 0.16 },
		chain = { low = 4, wide = 7, many = 3, long = 0.2 },
		bells = { low = 19, wide = 5, many = 2, long = 0.1 },
	}
	local k = kinds[kind]
	local out = {}
	if k then
		for i = 1, k.many do
			table.insert(out, { tone = k.low + math.floor(chance() * k.wide), loud = 0.55 + 0.45 * chance(), after = (i - 1 + chance() * 0.6) / k.many * k.long })
		end
	end
	return out
end
-- Where the body is drawn for somebody whose eyes are at `ex, ez`: it reaches for
-- them, but a coat that fills the screen shows nobody who is there.
function M.apart(x: number, z: number, ex: number, ez: number, keep: number): (number, number)
	local dx, dz = x - ex, z - ez
	local far = math.sqrt(dx * dx + dz * dz)
	if far >= keep then
		return x, z
	elseif far < 0.05 then
		return ex, ez - keep
	end
	return ex + dx / far * keep, ez + dz / far * keep
end
return M
