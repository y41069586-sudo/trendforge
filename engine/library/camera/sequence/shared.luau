--!strict
--[[
	camera/sequence (shared): the pure timeline behind cutscenes.

	A timeline is a list of shots (each with duration and easing) plus cues
	(subtitles, named events) at absolute times. Sample(t) says which shot is
	active and how far through it is (eased); CuesBetween(t0, t1) returns the
	cues to fire in that window, so the player fires each cue exactly once.
	No Roblox types: the client turns shot + alpha into a camera CFrame.
]]

export type Easing =
	"linear"
	| "inSine"
	| "outSine"
	| "inOutSine"
	| "inQuad"
	| "outQuad"
	| "inOutQuad"
	| "inCubic"
	| "outCubic"
	| "inOutCubic"
	| "outBack"
	| "inExpo"
	| "outExpo"

export type Shot = { duration: number, easing: Easing? }
export type Cue = { at: number, kind: "subtitle" | "event", text: string?, name: string?, duration: number? }
export type Sample = { shot: number, alpha: number, done: boolean }

local EASINGS: { [string]: (number) -> number } = {
	linear = function(x)
		return x
	end,
	inSine = function(x)
		return 1 - math.cos(x * math.pi / 2)
	end,
	outSine = function(x)
		return math.sin(x * math.pi / 2)
	end,
	inOutSine = function(x)
		return -(math.cos(math.pi * x) - 1) / 2
	end,
	inQuad = function(x)
		return x * x
	end,
	outQuad = function(x)
		return 1 - (1 - x) * (1 - x)
	end,
	inOutQuad = function(x)
		return if x < 0.5 then 2 * x * x else 1 - (-2 * x + 2) ^ 2 / 2
	end,
	inCubic = function(x)
		return x * x * x
	end,
	outCubic = function(x)
		return 1 - (1 - x) ^ 3
	end,
	inOutCubic = function(x)
		return if x < 0.5 then 4 * x * x * x else 1 - (-2 * x + 2) ^ 3 / 2
	end,
	outBack = function(x)
		local c1 = 1.70158
		local c3 = c1 + 1
		return 1 + c3 * (x - 1) ^ 3 + c1 * (x - 1) ^ 2
	end,
	inExpo = function(x)
		return if x == 0 then 0 else 2 ^ (10 * x - 10)
	end,
	outExpo = function(x)
		return if x == 1 then 1 else 1 - 2 ^ (-10 * x)
	end,
}

local Timeline = {}
Timeline.__index = Timeline
Timeline.Easings = EASINGS

export type Timeline = typeof(setmetatable(
	{} :: { shots: { Shot }, cues: { Cue }, starts: { number }, length: number },
	Timeline
))

function Timeline.ease(easing: string?, x: number): number
	local fn = EASINGS[easing or "inOutSine"]
	assert(fn, `camera/sequence: unbekanntes Easing "{easing}"`)
	return fn(math.clamp(x, 0, 1))
end

function Timeline.new(shots: { Shot }, cues: { Cue }?): Timeline
	assert(#shots > 0, "camera/sequence: mindestens eine Einstellung")
	local starts = {}
	local length = 0
	for i, shot in shots do
		assert(shot.duration > 0, `camera/sequence: Einstellung {i} braucht duration > 0`)
		if shot.easing then
			assert(EASINGS[shot.easing], `camera/sequence: unbekanntes Easing "{shot.easing}"`)
		end
		starts[i] = length
		length += shot.duration
	end
	local sorted = table.clone(cues or {})
	table.sort(sorted, function(a: Cue, b: Cue)
		return a.at < b.at
	end)
	return setmetatable({ shots = shots, cues = sorted, starts = starts, length = length }, Timeline)
end

function Timeline.Sample(self: Timeline, t: number): Sample
	if t >= self.length then
		return { shot = #self.shots, alpha = 1, done = true }
	end
	t = math.max(t, 0)
	for i = #self.shots, 1, -1 do
		if t >= self.starts[i] then
			local shot = self.shots[i]
			local x = (t - self.starts[i]) / shot.duration
			return { shot = i, alpha = Timeline.ease(shot.easing, x), done = false }
		end
	end
	return { shot = 1, alpha = 0, done = false }
end

--- Cues with t0 < at <= t1 (a cue at 0 fires on the first step from -1).
function Timeline.CuesBetween(self: Timeline, t0: number, t1: number): { Cue }
	local out = {}
	for _, cue in self.cues do
		if cue.at > t0 and cue.at <= t1 then
			table.insert(out, cue)
		end
	end
	return out
end

function Timeline.majority(members: { [number]: boolean }): boolean
	local count, votes = 0, 0
	for _, voted in members do
		count += 1
		if voted then
			votes += 1
		end
	end
	return count > 0 and votes * 2 > count
end

function Timeline.caption(line: any, locale: string): string
	local text = if string.sub(locale, 1, 2) == "de" and line.de and line.de ~= "" then line.de else line.text
	return if line.speaker and line.speaker ~= "" then line.speaker .. ": " .. text else text
end

return Timeline
