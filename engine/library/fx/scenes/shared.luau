--!strict
-- A director for any scene. A scene is written down as cues: who does what and
-- when, what the light, the camera and the effects do. This file says how it all
-- looks at one moment, as pure numbers, so films and the game look alike.
local M = {}
local sin, cos, max, min, exp, floor, rad, deg = math.sin, math.cos, math.max, math.min, math.exp, math.floor, math.rad, math.deg
local PI, TAU = math.pi, math.pi * 2

export type V = { number } -- x, y, z
export type Cue = {
	at: number, long: number, what: string, who: string, act: string, to: V,
	size: number, turn: number, high: number, count: number, color: string, text: string,
}
export type Cast = { who: string, model: string, at: V, turn: number, scale: number, hidden: boolean }
export type Scene = { name: string, seconds: number, cast: { Cast }, cues: { Cue } }
-- One block, ball or post of an effect. turn: degrees around x, y, z.
export type Bit = { form: string, at: V, turn: V, size: V, color: string, clear: number, glow: boolean }
export type Actor = {
	who: string, model: string, at: V, turn: number, scale: number, shown: boolean,
	act: string, since: number, roll: number, tilt: number, press: number, going: number,
}
export type Frame = {
	actors: { Actor }, bits: { Bit },
	eye: V?, look: V?, fov: number, share: number,
	-- Seen through somebody's own eyes, how the head leans, how far the lids are shut.
	own: boolean, lean: number, lids: number,
	dark: number, tint: string, flash: number, flashColor: string, shake: number,
	words: { { text: string, k: number, color: string, place: string } },
	lamp: { at: V, color: string, power: number }?,
}

-- How much of everything, from 1 (nice) to 5 (the whole server looks).
M.much = { 0.45, 0.7, 1, 1.4, 1.9 }
M.large = { 0.72, 0.86, 1, 1.2, 1.5 }
M.party = { "ffd21f", "ff5fa8", "3ddcff", "7dff5a", "a45bff", "ffffff" }
M.most = 260

local function clamp(v: number, a: number, b: number): number
	return max(a, min(b, v))
end
local function smooth(t: number): number
	t = clamp(t, 0, 1)
	return t * t * (3 - 2 * t)
end
-- Always the same numbers for the same thing, so nothing flickers.
local function roll(a: number, b: number): number
	local v = sin(a * 127.1 + b * 311.7) * 43758.5453
	return v - floor(v)
end
local function aim(x: number, y: number, z: number): V
	return { deg(math.atan2(y, math.sqrt(x * x + z * z))), deg(math.atan2(-x, -z)), 0 }
end
-- Fades in and out within its own time.
local function fade(t: number, long: number, before: number, after: number): number
	return smooth(t / before) * smooth((long - t) / after)
end

type Draw = (form: string, at: V, turn: V, size: V, color: string, clear: number, glow: boolean) -> ()
type Effect = (put: Draw, c: Cue, t: number, p: V, n: number, k: number, seed: number) -> ()
local flat: V = { 0, 0, 0 }
local effects: { [string]: Effect } = {}
-- Beams that turn around the middle. They come from behind, so they frame whoever
-- stands there and never cover the face.
function effects.rays(put, c, t, p, n, k, seed)
	local on = fade(t, c.long, 0.25, 0.4)
	for i = 1, n do
		local a = i / n * TAU + t * 0.45
		local up = (roll(seed, i) - 0.32) * 1.7
		local d = { cos(a) * cos(up), sin(a) * cos(up), 0.25 + 0.5 * roll(i, 3) }
		local start = 1 + c.size * 0.14
		local far = (c.size * (0.7 + 0.5 * roll(i, seed))) * k * on
		if far > 0.1 then
			local wide = (0.16 + 0.03 * c.size) * (0.6 + 0.4 * sin(t * 5 + i * 2)) * k
			put("block", { p[1] + d[1] * (far / 2 + start), p[2] + d[2] * (far / 2 + start), p[3] + 1 + d[3] * (far / 2 + start) }, aim(d[1], d[2], d[3]), { wide, wide, far }, if i % 3 == 0 then "ffffff" else c.color, 1 - 0.55 * on, true)
		end
	end
end
-- A shock wave of blocks that runs outwards on the ground.
function effects.ring(put, c, t, p, n, k)
	local q = clamp(t / c.long, 0, 1)
	local r = c.size * k * (1 - (1 - q) ^ 3)
	local left = 1 - q
	for i = 1, n do
		local a = i / n * TAU
		put("block", { p[1] + cos(a) * r, p[2] + 0.2 + 0.5 * left, p[3] + sin(a) * r }, { 0, -deg(a) + 90, 0 }, { TAU * r / n * 0.92 + 0.05, 0.25 + 0.9 * left * k, 0.4 + 0.7 * left }, c.color, q * q, true)
	end
end
function effects.glow(put, c, t, p, _, k)
	local on = fade(t, c.long, 0.3, 0.35) * (1 + 0.07 * sin(t * 9))
	for i, share in { 1, 0.68, 0.4 } do
		local s = max(0.05, c.size * k * share * on)
		put("ball", p, flat, { s, s, s }, if i == 3 then "ffffff" else c.color, ({ 0.88, 0.76, 0.5 })[i], true)
	end
end
-- Light that shoots into the sky.
function effects.pillar(put, c, t, p, _, k)
	local on = fade(t, c.long, 0.16, 0.45)
	local tall = 90 * smooth(t / 0.22)
	for i, share in { 1, 0.5 } do
		local w = max(0.05, c.size * k * share * on * (1 + 0.06 * sin(t * 24 + i)))
		put("can", { p[1], p[2] + tall / 2, p[3] }, flat, { w, max(0.1, tall), w }, if i == 2 then "ffffff" else c.color, if i == 2 then 0.35 else 0.68, true)
	end
end
function effects.bolt(put, c, t, p, n, k, seed)
	-- A new way down every few frames, dark in between.
	local beat = floor(t / 0.11)
	if t % 0.11 > 0.075 or t > c.long then
		return
	end
	for b = 1, max(1, floor(n)) do
		local x, y, z = p[1] + (roll(beat, b) - 0.5) * 14, p[2] + 46, p[3] + 6 + roll(b, beat) * 10
		for i = 1, 7 do
			local s = i / 7
			local wild = (1 - s) * 9
			local tx = p[1] + (roll(beat * 7 + i, b + seed) - 0.5) * wild
			local ty = p[2] + 46 * (1 - s)
			local tz = p[3] + (roll(beat * 5 + i, b * 3 + seed) - 0.5) * wild
			local dx, dy, dz = tx - x, ty - y, tz - z
			local far = math.sqrt(dx * dx + dy * dy + dz * dz)
			put("block", { (x + tx) / 2, (y + ty) / 2, (z + tz) / 2 }, aim(dx, dy, dz), { 0.55 * k, 0.55 * k, far + 0.3 }, if i % 2 == 0 then "ffffff" else c.color, 0.05, true)
			x, y, z = tx, ty, tz
		end
	end
end
-- Light is drawn in from all sides, faster and faster.
function effects.gather(put, c, t, p, n, k, seed)
	for i = 1, n do
		local own = roll(seed, i)
		local speed = 0.8 + t / c.long * 1.7
		local q = (t * speed + own) % 1
		local r = c.size * k * (1 - q) ^ 1.5
		local a = own * 40 + q * 4
		local s = (0.12 + 0.028 * c.size * q) * k
		put("block", { p[1] + cos(a) * r, p[2] + (roll(i, seed) - 0.35) * r * 1.2, p[3] + sin(a) * r }, { t * 300 + i * 40, t * 200, 0 }, { s, s, s }, if i % 5 == 0 then "ffffff" else c.color, 1 - smooth(q * 3) * (1 - smooth((q - 0.86) / 0.14)) * smooth((c.long - t) / 0.15), true)
	end
end
function effects.sparks(put, c, t, p, n, k, seed)
	local q = t / c.long
	for i = 1, n do
		local a, up = roll(seed, i) * TAU, roll(i, seed) * 1.35 - 0.2
		local v = c.size * k * (0.6 + roll(i * 3, seed)) * 1.5
		local far = v * (1 - exp(-t * 2.6)) / 2.6 * 1.7
		local y = p[2] + sin(up) * far + 2 * t - 13 * t * t * 0.5
		local s = (0.3 + 0.35 * roll(i, 5)) * k * (1 - q)
		if s > 0.02 and y > 0 then
			put("block", { p[1] + cos(a) * cos(up) * far, y, p[3] + sin(a) * cos(up) * far }, { t * 400 + i * 30, i * 50, 0 }, { s, s, s }, if i % 3 == 0 then "ffffff" else c.color, 0, true)
		end
	end
end
function effects.paper(put, c, t, p, n, k, seed)
	for i = 1, n do
		local a = roll(seed, i) * TAU
		local out = c.size * k * (0.3 + 0.9 * roll(i, seed)) * (1 - exp(-t * 3.2))
		local up = (6 + 9 * roll(i * 7, seed)) * k * (1 - exp(-t * 4))
		local y = p[2] + up - max(0, t - 0.25) * (2.2 + 1.6 * roll(i, 2))
		if y > 0.1 then
			put("block", { p[1] + cos(a) * out + sin(t * 3 + i) * 0.5, y, p[3] + sin(a) * out }, { t * 210 + i * 70, i * 33, t * 160 + i * 20 }, { 0.62, 0.06, 0.4 }, if c.color ~= "" and i % 2 == 0 then c.color else M.party[i % #M.party + 1], clamp((t - c.long + 0.5) * 2, 0, 1), false)
		end
	end
end
-- One after another they rise and burst.
function effects.rockets(put, c, t, p, n, k, seed)
	for i = 1, n do
		local own = t - (i - 1) * c.long * 0.62 / max(1, n)
		local x, z = p[1] + (roll(seed, i) - 0.5) * c.size * 2.2, p[3] + 5 + roll(i, seed) * c.size * 0.6
		local top = p[2] + 13 + roll(i, 9) * 9
		local color = if i % 2 == 1 and c.color ~= "" then c.color else M.party[i % #M.party + 1]
		if own > 0 and own < 0.5 then
			local y = p[2] + (top - p[2]) * (1 - (1 - own / 0.5) ^ 2)
			put("block", { x, y, z }, flat, { 0.35, 1.8, 0.35 }, "fff2c0", 0.1, true)
		elseif own >= 0.5 and own < 1.5 then
			local b = own - 0.5
			for j = 1, 16 do
				local a, up = j * 2.4, 1 - 2 * (j - 0.5) / 16
				local r = 6 * k * (1 - exp(-b * 4.5))
				local w = math.sqrt(1 - up * up)
				local s = 0.6 * k * (1 - b)
				put("block", { x + cos(a) * w * r, top + up * r - b * b * 4, z + sin(a) * w * r }, { j * 40, j * 70, 0 }, { s, s, s }, if j % 5 == 0 then "ffffff" else color, 0, true)
			end
		end
	end
end
function effects.smoke(put, c, t, p, n, k, seed)
	local q = t / c.long
	for i = 1, n do
		local a = i / n * TAU + roll(seed, i)
		local out = c.size * k * (1 - exp(-t * 3)) * (0.5 + 0.6 * roll(i, seed))
		local s = c.size * k * (0.28 + 0.3 * roll(i, 3)) * (0.5 + 0.9 * q)
		put("ball", { p[1] + cos(a) * out, p[2] + 0.5 + s * 0.3 + t * 1.6 * roll(i, 4), p[3] + sin(a) * out }, flat, { s, s, s }, c.color, 0.25 + 0.75 * q, false)
	end
end
function effects.stars(put, c, t, p, n, k)
	local on = fade(t, c.long, 0.2, 0.3)
	for i = 1, n do
		local a = i / n * TAU + t * 3.4
		local s = max(0.03, 0.7 * k * on)
		local at = { p[1] + cos(a) * c.size, p[2] + sin(t * 4 + i) * 0.3, p[3] + sin(a) * c.size }
		put("block", at, { 0, deg(-a), 45 }, { s * 0.25, s, s }, c.color, 0, true)
		put("block", at, { 0, deg(-a), 0 }, { s * 0.25, s, s }, c.color, 0, true)
	end
end
-- The ground jumps up in rings, one block after another.
function effects.wave(put, c, t, p, n, k)
	local rings = max(2, floor(n / 9))
	for r = 1, rings do
		local own = clamp((t - r * c.long * 0.5 / rings) / (c.long * 0.5), 0, 1)
		local up = sin(own * PI) * (1.5 + 0.25 * (rings - r)) * k
		if up > 0.02 then
			local far = c.size * k * r / rings
			local m = 5 + r * 3
			for i = 1, m do
				local a = i / m * TAU + r
				put("block", { p[1] + cos(a) * far, p[2] + up / 2 - 0.1, p[3] + sin(a) * far }, { 0, -deg(a) + 90, 0 }, { TAU * far / m * 0.86, up, c.size * k / rings * 0.8 }, c.color, 0, false)
			end
		end
	end
end
function effects.cracks(put, c, t, p, n, k, seed)
	local on = smooth(t / 0.18)
	local gone = clamp((t - c.long + 0.5) * 2, 0, 1)
	for i = 1, n do
		local a = (i + roll(seed, i) * 0.7) / n * TAU
		local x, z = p[1], p[3]
		for j = 1, 3 do
			local far = c.size * k * on / 3 * (0.7 + 0.5 * roll(i, j))
			local own = a + (roll(i * 5, j) - 0.5) * 0.9
			local nx, nz = x + cos(own) * far, z + sin(own) * far
			put("block", { (x + nx) / 2, p[2] + 0.06, (z + nz) / 2 }, { 0, -deg(own) + 90, 0 }, { 0.62 * k * (1.15 - j / 3), 0.06, far + 0.2 }, c.color, gone, true)
			x, z = nx, nz
		end
	end
end
-- What it was made of flies away, bounces once and stays lying.
function effects.chunks(put, c, t, p, n, k, seed)
	for i = 1, n do
		local a = roll(seed, i) * TAU
		local v = c.size * k * (0.4 + 0.8 * roll(i, seed))
		local up = 11 + 9 * roll(i, 6)
		local pull = 38
		local y = p[2] + up * t - pull * t * t / 2
		local land = (up + math.sqrt(up * up + 2 * pull * p[2])) / pull
		local free = t
		if t > land then
			local b = t - land
			y = max(0, up * 0.35 * b - pull * b * b / 2)
			free = land + min(b, up * 0.7 / pull) * 0.5
		end
		local s = (0.55 + 0.9 * roll(i, 8)) * k * (1 - smooth((t - c.long + 0.5) * 2))
		if s > 0.03 then
			put("block", { p[1] + cos(a) * v * free, y + s / 2, p[3] + sin(a) * v * free }, { free * 330 + i * 9, i * 41, free * 210 }, { s, s, s }, if i % 4 == 0 then "ffffff" else c.color, 0, false)
		end
	end
end
M.effects = effects
-- How many pieces an effect has if nobody says so.
M.counts = {
	rays = 14, ring = 30, glow = 3, pillar = 2, bolt = 2, gather = 26, sparks = 30, paper = 46,
	rockets = 5, smoke = 11, stars = 5, wave = 36, cracks = 9, chunks = 18,
}

local function eased(c: Cue, t: number): number
	local q = if c.long <= 0.001 then 1 else clamp((t - c.at) / c.long, 0, 1)
	if c.act == "cut" then
		return if t >= c.at then 1 else 0
	elseif c.act == "fall" then
		return q * q
	elseif c.act == "spring" then
		return if q >= 1 then 1 else 1 - exp(-6.5 * q) * cos(11 * q)
	elseif c.act == "even" or c.act == "ride" then
		return q
	end
	return smooth(q)
end
function M.fill(text: string, words: { [string]: string }?): string
	return (text:gsub("{(%w+)}", function(key)
		return if words and words[key] then words[key] else ""
	end))
end
-- Cues in their order. Whoever writes a scene need not sort.
function M.ready(scene: any): Scene
	local cues: { any } = table.clone(scene.cues)
	for i, c in cues do
		cues[i] = table.clone(c)
		cues[i].index = i
	end
	table.sort(cues, function(a: any, b: any)
		return if a.at == b.at then a.index < b.index else a.at < b.at
	end)
	local out = table.clone(scene)
	out.cues = cues
	return out
end
type Look = { x: number, y: number, z: number, far: number, turn: number, high: number, fov: number }
function M.at(scene: Scene, t: number, strength: number, words: { [string]: string }?): Frame
	local s = clamp(floor(strength + 0.5), 1, 5)
	local much, large = M.much[s], M.large[s]
	local actors: { [string]: Actor } = {}
	local list: { Actor } = {}
	for _, c in scene.cast do
		local a: Actor = {
			who = c.who, model = c.model, at = { c.at[1], c.at[2], c.at[3] }, turn = c.turn, scale = c.scale, shown = not c.hidden,
			act = "idle", since = 0, roll = 0, tilt = 0, press = 0, going = 0,
		}
		actors[c.who] = a
		table.insert(list, a)
	end
	local f: Frame = {
		actors = list, bits = {}, fov = 60, share = 0, own = false, lean = 0, lids = 0, dark = 0, tint = "", flash = 0, flashColor = "ffffff", shake = 0, words = {},
	}
	local function put(form: string, at: V, turn: V, size: V, color: string, clear: number, glow: boolean)
		if #f.bits < M.most and clear < 0.99 then
			table.insert(f.bits, { form = form, at = at, turn = turn, size = size, color = color, clear = clear, glow = glow })
		end
	end
	local later: { { c: Cue, t: number } } = {}
	local lights: { { c: Cue, t: number } } = {}
	local shots: { { c: Cue, share: number } } = {}
	local views: { { c: Cue, share: number } } = {}
	for _, c in scene.cues do
		if t < c.at then
			break
		end
		local own = t - c.at
		local a = actors[c.who]
		if effects[c.what] then
			if own <= c.long then
				table.insert(later, { c = c, t = own })
			end
		elseif c.what == "light" then
			if own <= c.long then
				table.insert(lights, { c = c, t = own })
			end
		elseif c.what == "see" then
			table.insert(shots, { c = c, share = eased(c, t) })
			f.own = false
		elseif c.what == "eyes" then
			table.insert(views, { c = c, share = eased(c, t) })
			f.own = true
		elseif c.what == "lids" then
			f.lids += (clamp(c.size, 0, 1) - f.lids) * eased(c, t)
		elseif c.what == "kick" then
			if own <= c.long then
				f.shake += c.size * large * (1 - own / c.long) ^ 2
			end
		elseif c.what == "dark" then
			f.dark = max(f.dark, c.size * fade(own, c.long, 0.3, 0.3))
			f.tint = if own <= c.long then c.color else f.tint
		elseif c.what == "flash" then
			if own <= c.long then
				f.flash = max(f.flash, c.size * (0.6 + 0.4 * large) * (1 - own / c.long) ^ 2)
				f.flashColor = c.color
			end
		elseif c.what == "words" then
			if own <= c.long then
				local k = (if own < 0.4 then 1 - exp(-13 * own) * cos(22 * own) else 1) * smooth((c.long - own) / 0.2)
				table.insert(f.words, { text = M.fill(c.text, words), k = k, color = c.color, place = if c.high < 0 then "low" elseif c.high > 0 then "small" else "top" })
			end
		elseif a then
			if c.what == "act" then
				a.act, a.since = c.act, own
			elseif c.what == "move" then
				local q = eased(c, t)
				local from = a.at
				a.at = {
					from[1] + (c.to[1] - from[1]) * q,
					from[2] + (c.to[2] - from[2]) * q + (if q > 0 and q < 1 then 4 * q * (1 - q) * c.high else 0),
					from[3] + (c.to[3] - from[3]) * q,
				}
				local dx, dz = c.to[1] - from[1], c.to[3] - from[3]
				a.going = if q > 0 and q < 1 and c.long > 0 then math.sqrt(dx * dx + dz * dz) / c.long else 0
				if c.act == "ride" and q > 0 and dx * dx + dz * dz > 0 then
					-- What runs on rails or climbs a hill keeps its nose on its way.
					local k = if c.long > 0 then clamp(own / min(0.4, c.long), 0, 1) else 1
					local head, up = deg(math.atan2(-dx, -dz)), deg(math.atan2(c.to[2] - from[2], math.sqrt(dx * dx + dz * dz)))
					a.turn += ((head - a.turn + 180) % 360 - 180) * k
					a.tilt += (up - a.tilt) * k
				end
				-- Coming down hard presses it flat for a moment.
				if c.act == "fall" and own > c.long then
					a.press += exp(-(own - c.long) * 8) * 0.34 * cos((own - c.long) * 26)
				end
			elseif c.what == "turn" then
				a.turn += c.turn * eased(c, t)
			elseif c.what == "grow" then
				a.scale *= 1 + (c.size - 1) * eased(c, t)
			elseif c.what == "shake" then
				if own <= c.long then
					-- Wilder and wilder until it ends.
					local q = own / c.long
					a.roll += sin(own * (30 + 26 * q)) * c.size * (0.25 + 0.75 * q)
					a.press += sin(own * 41) * 0.012 * c.size * q
				end
			elseif c.what == "show" then
				a.shown = true
			elseif c.what == "hide" then
				a.shown = false
			end
		end
	end
	-- Where something happens: at somebody, or at a place of the stage.
	local function spot(c: Cue): V
		local a = actors[c.who]
		return if a then { a.at[1] + c.to[1], a.at[2] + c.to[2], a.at[3] + c.to[3] } else c.to
	end
	-- There is one lamp. The last one lit counts, an effect that shines goes first.
	for _, e in lights do
		local c = e.c
		f.lamp = { at = spot(c), color = c.color, power = c.size * fade(e.t, c.long, 0.12, 0.25) }
	end
	for i, e in later do
		local c = e.c
		local n = max(1, floor((if c.count > 0 then c.count else (M.counts :: any)[c.what]) * (if c.what == "ring" or c.what == "glow" or c.what == "pillar" then 1 else much) + 0.5))
		local p = spot(c)
		effects[c.what](put :: any, c, e.t, p, n, large, (c :: any).index or i)
		if c.what == "glow" or c.what == "pillar" or c.what == "bolt" or c.what == "rays" then
			f.lamp = { at = { p[1], p[2] + 1, p[3] }, color = c.color, power = large * fade(e.t, c.long, 0.15, 0.3) }
		end
	end
	local now: Look? = nil
	for i, shot in shots do
		local c = shot.c
		local p = spot(c)
		local new: Look = { x = p[1], y = p[2], z = p[3], far = c.size, turn = c.turn, high = c.high, fov = if c.count > 0 then c.count else 60 }
		if not now then
			now = new
			f.share = shot.share
		else
			local q = shot.share
			local mixed: any = {}
			for key, v in now :: any do
				mixed[key] = v + ((new :: any)[key] - v) * q
			end
			now = mixed
			f.share = max(f.share, if i > 1 then q else 0)
		end
	end
	if now then
		local a = rad(now.turn)
		f.look = { now.x, now.y, now.z }
		f.eye = { now.x + sin(a) * now.far, now.y + now.high, now.z - cos(a) * now.far }
		f.fov = now.fov
	end
	if f.own then
		local v: { number } = {}
		for i, shot in views do
			local c = shot.c
			local p = spot(c)
			local new = { p[1], p[2], p[3], c.turn, c.high, if c.count > 0 then c.count else 70, c.size }
			for k = 1, 7 do
				v[k] = if i == 1 then new[k] else v[k] + (new[k] - v[k]) * shot.share
			end
		end
		local yaw, up = rad(v[4]), rad(v[5])
		f.eye = { v[1], v[2], v[3] }
		f.look = { v[1] + sin(yaw) * cos(up) * 10, v[2] + sin(up) * 10, v[3] - cos(yaw) * cos(up) * 10 }
		f.fov, f.lean, f.share = v[6], v[7], 1
	end
	return f
end
-- "Ada: Run." is a line of Ada.
function M.line(text: string): (string, string)
	local who, words = text:match("^([^:]+):%s*(.+)$")
	return who or "", words or text
end
-- Sounds and spoken lines are heard once, when the clock passes them.
function M.heard(scene: Scene, before: number, now: number): { Cue }
	local out = {}
	for _, c in scene.cues do
		if (c.what == "sound" or c.what == "say") and c.at > before and c.at <= now then
			table.insert(out, c)
		end
	end
	return out
end
-- The whole stage as large as who it is about: a boss may be many times larger
-- than its drawing.
function M.grow(f: Frame, k: number): Frame
	if k == 1 then
		return f
	end
	local function to(v: V?)
		if v then
			for i = 1, 3 do
				v[i] *= k
			end
		end
	end
	for _, a in f.actors do
		to(a.at)
		a.scale *= k
		a.going *= k
	end
	for _, b in f.bits do
		to(b.at)
		to(b.size)
	end
	to(f.eye)
	to(f.look)
	if f.lamp then
		to(f.lamp.at)
	end
	return f
end
-- A wall between the camera and what it looks at pulls the camera in front of
-- that wall. A thing lying right on the wall leaves no room in front of it: there
-- the camera stays where the scene put it, a view of nothing from nowhere is none.
-- `free` is the way from what it looks at to the wall. Comes back how much of it counts.
function M.nearer(free: number): number?
	return if free < 1.1 then nil else 0.92
end
-- The scene of this event, the most exact one first.
function M.choose(scenes: { any }, on: string, name: string): any
	local open: any = nil
	for _, scene in scenes do
		if scene.on == on or scene.name == on then
			if scene.only ~= "" and string.lower(scene.only) == string.lower(name) then
				return scene
			elseif scene.only == "" and not open then
				open = scene
			end
		end
	end
	return open
end
return M
