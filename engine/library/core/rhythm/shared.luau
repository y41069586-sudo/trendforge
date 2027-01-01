--!strict
-- Songs as lists of notes, and how well one was hit. Both sides make the same list out of the same song.
local M = {}
export type Note = { at: number, lane: number, tone: number }
local scale = { 0, 2, 4, 7, 9, 12, 14, 16, 19, 21 }
local function dice(seed: number): () -> number
	local state = (seed * 7919 + 104729) % 2147483647
	return function(): number
		state = state * 48271 % 2147483647
		return state / 2147483647
	end
end
--- The notes of a song and how many seconds it lasts.
function M.chart(song: any): ({ Note }, number)
	local step = 60 / song.bpm / song.steps
	local notes: { Note } = {}
	if song.notes ~= "" then
		local i = 0
		for letter in string.gmatch(song.notes, "%S") do
			local lane = tonumber(letter)
			local pair = if lane then nil else string.find("abcdef", letter, 1, true)
			local first = lane or pair
			if first and first >= 1 and first <= song.lanes then
				table.insert(notes, { at = i * step, lane = first, tone = scale[first * 2 - 1] })
				if pair then
					local other = first % song.lanes + 1
					table.insert(notes, { at = i * step, lane = other, tone = scale[other * 2] })
				end
			end
			i += 1
		end
		return notes, i * step + 0.6
	end
	-- It writes itself: a phrase, again, another one, the first once more, like most songs.
	local roll = dice(song.seed)
	local bar = 4 * song.steps
	local function phrase(): { any }
		local out = {}
		local at = 3 + math.floor(roll() * 4)
		for i = 0, bar * 2 - 1 do
			local strong = i % song.steps == 0
			local chance = if i == 0 then 1 elseif strong then 0.45 + 0.5 * song.hard else 0.75 * song.hard
			if roll() < chance then
				at = math.clamp(at + math.floor(roll() * 5) - 2, 1, #scale)
				table.insert(out, { i = i, tone = at, two = strong and song.lanes > 2 and roll() < (song.hard - 0.5) * 0.6 })
			end
		end
		return out
	end
	local a, b = phrase(), phrase()
	local all = math.max(1, math.floor(song.seconds / step))
	local part = 0
	while part * bar * 2 < all do
		for _, one in if part % 4 == 2 then b else a do
			local i = part * bar * 2 + one.i
			if i < all then
				local lane = math.clamp(math.ceil(one.tone / #scale * song.lanes), 1, song.lanes)
				table.insert(notes, { at = i * step, lane = lane, tone = scale[one.tone] })
				if one.two then
					table.insert(notes, { at = i * step, lane = lane % song.lanes + 1, tone = scale[one.tone] + 12 })
				end
			end
		end
		part += 1
	end
	return notes, all * step + 0.6
end
--- 1 perfect, 2 good, 3 late, nil too far away.
function M.judge(off: number, c: any): number?
	local far = math.abs(off)
	return if far <= c.perfect then 1 elseif far <= c.good then 2 elseif far <= c.late then 3 else nil
end
function M.worth(kind: number): number
	return ({ 1, 0.7, 0.35 })[kind] or 0
end
function M.stars(share: number, c: any): number
	return if share >= c.three then 3 elseif share >= c.two then 2 elseif share >= 0.2 then 1 else 0
end
--- The most points anybody can have after so many seconds.
function M.most(notes: { Note }, seconds: number, late: number): number
	local n = 0
	for _, note in notes do
		if note.at <= seconds + late + 0.3 then
			n += 1
		end
	end
	return n
end
--- How far a note has run, 0 at the top, 1 on the line.
function M.run(at: number, now: number, speed: number): number
	return 1 - (at - now) / speed
end
return M
