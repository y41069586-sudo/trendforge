--!strict
-- How long a line takes, who says it and what stands on the screen meanwhile.
local M = {}
-- Seconds somebody needs to say or to read a line.
function M.long(text: string, speed: number): number
	local marks = select(2, text:gsub("[%.%?!,:;%-]", ""))
	return math.clamp((0.7 + #text / 15 + marks * 0.16) / math.clamp(speed, 0.5, 2), 1.3, 24)
end
-- How high a line stands once it is wrapped. A little generous, no word may hide.
function M.tall(text: string, wide: number, size: number): number
	local room = math.max(4, math.floor(wide / (size * 0.56)))
	local lines, at = 1, 0
	for word in text:gmatch("%S+") do
		local long = utf8.len(word) or #word
		if at > 0 and at + 1 + long > room then
			lines += 1
			at = 0
		end
		at += long + if at > 0 then 1 else 0
	end
	return math.ceil(lines * size * 1.22) + 2
end
-- Lines wait for each other. An important one throws out what waits.
function M.push(queue: { any }, line: any, now: boolean)
	if now then
		table.clear(queue)
	end
	-- A call that repeats while nobody could hear it yet is heard once.
	for _, l in queue do
		if type(l) == "table" and l.who == line.who and l.text == line.text then
			return
		end
	end
	if #queue < 12 then
		table.insert(queue, line)
	end
end
-- Short tones in place of a voice: one per syllable or so, always the same for
-- the same line, so it sounds like talking and not like noise.
function M.murmur(text: string, base: number): { { at: number, tone: number } }
	local out = {}
	local at = 0
	for word in text:gmatch("%S+") do
		for i = 1, math.max(1, math.ceil(#word / 4)) do
			local v = word:byte(math.min(#word, i)) or 97
			table.insert(out, { at = at, tone = base + v % 6 - 2 })
			at += 0.13
		end
		at += if word:match("[%.%?!]$") then 0.4 elseif word:match(",$") then 0.22 else 0.06
	end
	return out
end
function M.find(speakers: { any }, key: string): any
	for _, s in speakers do
		if s.key == key then
			return s
		end
	end
	return nil
end
return M
