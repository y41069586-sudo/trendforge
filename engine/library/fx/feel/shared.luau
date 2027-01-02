--!strict
-- What reactions sound and look like, and the notes of the music. Pure data and
-- arithmetic. One clean tone that ships with every Roblox client is played at
-- different speeds, so a semitone is a factor of 2^(1/12).
local M = {}

-- Files inside the Roblox client. None of them needs an upload or permission.
M.tone = "rbxasset://sounds/volume_slider.ogg"
M.boom = "rbxasset://sounds/impact_explosion_03.mp3"
M.splash = "rbxasset://sounds/impact_water.mp3"
M.thud = "rbxasset://sounds/action_jump_land.mp3"
-- What a key or plate sounds like under a foot, the same free sounds buttons use.
M.presses = { click = 15675059323, soft = 15675032796 }

export type Look = {
	-- semitone, delay in seconds, loudness
	notes: { { number } },
	burst: number,
	color: string,
	shake: number,
	zoom: number,
	heat: number,
	flash: string?,
	extra: string?,
	warns: boolean?,
	speed: number?,
}
local function look(
	notes: { { number } },
	burst: number,
	color: string,
	shake: number,
	zoom: number,
	heat: number,
	more: any?
): Look
	local l: any = { notes = notes, burst = burst, color = color, shake = shake, zoom = zoom, heat = heat }
	for k, v in more or {} do
		l[k] = v
	end
	return l
end
M.cues = {
	tick = look({ { 12, 0, 0.35 } }, 0, "ffffff", 0, 0, 0),
	step = look({ { 0, 0, 0.7 }, { 7, 0.07, 0.6 } }, 6, "", 0, 0, 0.05),
	collect = look({ { 7, 0, 0.8 }, { 12, 0.05, 0.6 } }, 10, "ffd23f", 0, 0, 0.08),
	coins = look({ { 12, 0, 0.7 }, { 16, 0.05, 0.6 }, { 19, 0.1, 0.6 } }, 14, "ffd23f", 0, 1, 0.1),
	reward = look({ { 0, 0, 0.8 }, { 4, 0.08, 0.8 }, { 7, 0.16, 0.8 }, { 12, 0.24, 1 } }, 26, "", 0, 3, 0.2),
	open = look(
		{ { -12, 0, 1 }, { -5, 0.1, 0.8 }, { 0, 0.2, 0.8 }, { 7, 0.32, 0.9 } },
		34,
		"8fd8ff",
		0.25,
		3,
		0.25,
		{ extra = "boom", speed = 1.7 }
	),
	gate = look({ { 7, 0, 0.8 }, { 14, 0.07, 0.8 } }, 12, "ffd23f", 0, 2, 0.12),
	lap = look({ { 0, 0, 0.8 }, { 7, 0.08, 0.8 }, { 12, 0.16, 1 } }, 24, "5fd0ff", 0, 4, 0.2),
	finish = look(
		{ { 0, 0, 1 }, { 4, 0.11, 0.9 }, { 7, 0.22, 0.9 }, { 12, 0.33, 1 }, { 7, 0.5, 0.7 }, { 12, 0.6, 0.8 }, { 16, 0.72, 1 } },
		60,
		"ffd23f",
		0.15,
		5,
		0.3
	),
	fall = look({ { 0, 0, 0.7 }, { -5, 0.1, 0.7 }, { -12, 0.22, 0.8 } }, 0, "8fd8ff", 0.2, 0, 0.05),
	deny = look({ { -5, 0, 0.7 }, { -6, 0.09, 0.7 } }, 0, "ff8a5c", 0, 0, 0),
	hurt = look(
		{ { -17, 0, 0.9 } },
		0,
		"ff5a4d",
		0.7,
		-3,
		0.35,
		{ flash = "ff3b30", extra = "thud", speed = 0.7 }
	),
	-- A fight has to be felt: air, a hit, a heavy hit, a giant that comes down.
	swing = look({ { -12, 0, 0.12 } }, 0, "ffffff", 0, 0, 0.02),
	hit = look({ { -5, 0, 0.35 } }, 0, "ffffff", 0.06, 0, 0.06, { extra = "thud", speed = 1.5 }),
	smash = look({ { -12, 0, 0.6 }, { -5, 0.04, 0.4 } }, 0, "ffd23f", 0.22, 2, 0.12, { extra = "thud", speed = 0.9 }),
	-- Thunder far away: no light in the eyes, no shaking, only the roll.
	thunder = look({}, 0, "ffffff", 0, 0, 0.03, { extra = "boom", speed = 0.42 }),
	slam = look({ { -24, 0, 0.8 } }, 24, "ffb36b", 0.6, -2, 0.3, { extra = "boom", speed = 1.2 }),
	alert = look({ { 1, 0, 0.8 }, { 7, 0.09, 0.9 }, { 1, 0.18, 0.8 } }, 0, "ff5a4d", 0.3, -4, 0.7, { warns = true }),
	fail = look({ { 3, 0, 0.8 }, { 0, 0.16, 0.8 }, { -4, 0.32, 0.8 }, { -9, 0.5, 0.9 } }, 0, "9aa3ad", 0.2, 0, 0),
} :: { [string]: Look }

-- Words over the world are bright on every ground: a dark colour keeps its tone
-- and is lifted until light words with a dark rim are read before wood or night.
function M.bright(r: number, g: number, b: number): (number, number, number)
	local light = 0.3 * r + 0.59 * g + 0.11 * b
	local up = if light >= 0.62 then 0 else (0.62 - light) / (1 - light)
	return r + (1 - r) * up, g + (1 - g) * up, b + (1 - b) * up
end
-- How long a warning stands on the sign: as long as two slow readers need.
function M.reads(text: string): number
	return math.clamp(1.6 + #text * 0.09, 2.5, 6)
end

-- What the interface says, per voice. Each sound is free to use in any game: id,
-- speed, loudness. Creators are Roblox itself and its partner library Pro Sound
-- Effects. `spare` is played with the built-in tone when a sound does not load.
export type Say = { id: number, speed: number, volume: number, more: number? }
M.voices = {
	toy = {
		hover = { id = 10066936758, speed = 1.1, volume = 0.22 },
		press = { id = 15675059323, speed = 1.08, volume = 0.6 },
		open = { id = 9113537815, speed = 1.15, volume = 0.45 },
		back = { id = 10066914500, speed = 1.1, volume = 0.5 },
		buy = { id = 10066947742, speed = 1, volume = 0.7, more = 9113849492 },
		deny = { id = 9120222027, speed = 0.8, volume = 0.4 },
	},
	tap = {
		hover = { id = 17208339919, speed = 1, volume = 0.18 },
		press = { id = 15675032796, speed = 1, volume = 0.55 },
		open = { id = 10128766965, speed = 1, volume = 0.45 },
		back = { id = 10066914500, speed = 0.95, volume = 0.45 },
		buy = { id = 9113728625, speed = 1, volume = 0.6 },
		deny = { id = 9113085665, speed = 0.9, volume = 0.25 },
	},
	beep = {
		hover = { id = 10066942189, speed = 1.2, volume = 0.18 },
		press = { id = 9113880475, speed = 1.1, volume = 0.4 },
		open = { id = 15675046931, speed = 1.2, volume = 0.4 },
		back = { id = 10066942189, speed = 0.8, volume = 0.4 },
		buy = { id = 17208380755, speed = 1, volume = 0.6 },
		deny = { id = 9113085764, speed = 1, volume = 0.25 },
	},
	page = {
		press = { id = 9126267420, speed = 1.2, volume = 0.45 },
		open = { id = 9118835420, speed = 1, volume = 0.6 },
		back = { id = 9113549210, speed = 1.1, volume = 0.45 },
		buy = { id = 9113849011, speed = 1, volume = 0.7 },
		deny = { id = 9120885223, speed = 0.8, volume = 0.45 },
	},
	soft = {
		press = { id = 10128760939, speed = 0.95, volume = 0.35 },
		open = { id = 15675037413, speed = 1, volume = 0.35 },
		back = { id = 10066914500, speed = 0.85, volume = 0.3 },
		buy = { id = 10066947742, speed = 0.92, volume = 0.45 },
		deny = { id = 9126267420, speed = 0.8, volume = 0.35 },
	},
	dread = {
		press = { id = 9119717523, speed = 0.85, volume = 0.35 },
		open = { id = 9114061295, speed = 0.9, volume = 0.4 },
		back = { id = 9114142431, speed = 0.9, volume = 0.35 },
		buy = { id = 9114026047, speed = 0.85, volume = 0.45 },
		deny = { id = 9114881875, speed = 0.9, volume = 0.4 },
	},
} :: { [string]: { [string]: Say } }
M.spare = {
	press = { { 12, 0, 0.35 } },
	open = { { 5, 0, 0.3 }, { 12, 0.05, 0.3 } },
	back = { { 12, 0, 0.3 }, { 5, 0.05, 0.3 } },
	buy = { { 12, 0, 0.5 }, { 16, 0.07, 0.5 }, { 19, 0.14, 0.5 }, { 24, 0.21, 0.6 } },
	deny = { { 0, 0, 0.45 }, { -5, 0.09, 0.45 } },
} :: { [string]: { { number } } }
function M.speed(semitone: number): number
	return 2 ^ (semitone / 12)
end

-- Quick repeats climb a friendly scale, so a run of pickups feels like a streak.
local ladder = { 0, 2, 4, 7, 9, 12, 14, 16, 19 }
function M.climb(count: number): number
	return ladder[math.clamp(math.floor(count), 1, #ladder)]
end

-- Heat is how much is going on, from 0 to 1. It falls off by itself, so a loud
-- moment is followed by a quiet one.
function M.cool(heat: number, dt: number, floor: number): number
	return math.max(floor, heat - dt * 0.035)
end
function M.warm(heat: number, amount: number): number
	return math.clamp(heat + amount * (1 - heat * 0.5), 0, 1)
end

export type Mood = { bpm: number, root: number, scale: { number }, chords: { { number } }, seed: number }
M.moods = {
	bright = {
		bpm = 104,
		root = 0,
		scale = { 0, 2, 4, 7, 9 },
		chords = { { 0, 4, 7 }, { -5, -1, 2 }, { -3, 0, 4 }, { -7, -3, 0 } },
		seed = 3,
	},
	calm = {
		bpm = 72,
		root = -2,
		scale = { 0, 2, 4, 7, 9 },
		chords = { { 0, 4, 7 }, { -3, 0, 4 }, { -7, -3, 0 }, { -5, -1, 2 } },
		seed = 11,
	},
	drive = {
		bpm = 132,
		root = -3,
		scale = { 0, 3, 5, 7, 10 },
		chords = { { 0, 3, 7 }, { -4, 0, 3 }, { -9, -5, -2 }, { -2, 2, 5 } },
		seed = 7,
	},
	tense = {
		bpm = 66,
		root = -7,
		scale = { 0, 1, 3, 7, 8 },
		chords = { { 0, 3, 7 }, { 1, 5, 8 }, { 0, 3, 7 }, { -4, 0, 3 } },
		seed = 19,
	},
	wonder = {
		bpm = 84,
		root = -1,
		scale = { 0, 2, 4, 6, 7, 9, 11 },
		chords = { { 0, 4, 7 }, { 2, 6, 9 }, { -3, 0, 4 }, { -5, -1, 2 } },
		seed = 23,
	},
} :: { [string]: Mood }

-- A stable number from 0 to 1 for each step, so a tune repeats and can be known.
local function dice(seed: number, n: number): number
	local x = math.sin(seed * 12.9898 + n * 78.233) * 43758.5453
	return x - math.floor(x)
end
export type Note = { beat: number, semitone: number, gain: number }
-- The notes of one bar of four beats. Little heat leaves bass and a few long
-- tones, more heat adds a beat and a faster melody.
function M.bar(name: string, index: number, heat: number): { Note }
	local mood = M.moods[name] or M.moods.bright
	local chord = mood.chords[index % #mood.chords + 1]
	local notes: { Note } = {}
	local function add(beat: number, semitone: number, gain: number)
		table.insert(notes, { beat = beat, semitone = mood.root + semitone, gain = gain })
	end
	add(0, chord[1] - 24, 1)
	if heat > 0.35 then
		add(2, chord[1] - 24, 0.8)
	end
	if heat > 0.6 then
		add(1, chord[1] - 12, 0.5)
		add(3, chord[1] - 12, 0.5)
	end
	for i, n in chord do
		add((i - 1) * (if heat > 0.3 then 0.5 else 1), n - 12, 0.35)
	end
	-- The melody has a two-bar phrase that returns, with small changes.
	local steps = if heat > 0.55 then 8 elseif heat > 0.2 then 4 else 2
	local phrase = index % 2
	for s = 0, steps - 1 do
		local beat = s * 4 / steps
		if dice(mood.seed + phrase, s + (if index % 8 >= 6 then 40 else 0)) < 0.45 + heat * 0.35 then
			local pick = math.floor(dice(mood.seed + 5, s + phrase * 16) * #mood.scale) + 1
			local note = mood.scale[pick]
			if beat % 2 == 0 then
				-- Strong beats land on the chord.
				note = chord[(pick - 1) % 3 + 1]
			end
			add(beat, note + (if heat > 0.75 and s % 4 == 3 then 12 else 0), 0.45)
		end
	end
	return notes
end

-- Which reaction fits a rule of core/rules, judged by its strongest effect.
local order = { "open", "raise", "close", "hurt", "launch", "send", "heal", "add", "speed", "set", "say" }
local fits: { [string]: string } = {
	open = "open",
	raise = "open",
	close = "fall",
	hurt = "hurt",
	launch = "gate",
	send = "gate",
	heal = "reward",
	speed = "gate",
}
function M.cueFor(rule: any): string
	for _, act in order do
		for _, e in rule.effects do
			if e.act == act then
				if act == "add" then
					return if e.value < 0 then "fall" elseif e.what == "Coins" then "coins" else "collect"
				end
				return fits[act] or "step"
			end
		end
	end
	return "step"
end
function M.isShared(rule: any): boolean
	for _, e in rule.effects do
		if e.act == "open" or e.act == "close" or e.act == "raise" or e.of == "world" then
			return true
		end
	end
	return false
end
function M.label(rule: any): string?
	for _, e in rule.effects do
		if e.act == "add" and e.value ~= 0 then
			return (if e.value > 0 then "+" else "") .. tostring(e.value)
		end
	end
	return nil
end

-- Lets short bursts through and drops what would only be noise.
function M.limit(perSecond: number)
	local tokens, last = perSecond, 0
	return function(now: number): boolean
		tokens = math.min(perSecond, tokens + (now - last) * perSecond)
		last = now
		if tokens < 1 then
			return false
		end
		tokens -= 1
		return true
	end
end
-- Whether one of the boards on the screen says these words already.
function M.same(text: string, ...: any): boolean
	local function plain(words: string): string
		return (words:lower():gsub("%W", ""))
	end
	local mine = plain(text)
	for _, other in { ... } :: { any } do
		if type(other) == "string" and other ~= "" and plain(other) == mine then
			return true
		end
	end
	return false
end
return M
