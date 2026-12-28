--!strict
-- A picture on the screen that is made for one game: pieces, and what moves while
-- something loads. Pure numbers, the client only lays them on the screen.
local M = {}
export type Move = { who: string, what: string, from: number, to: number, at: number, till: number, each: number, way: string, again: number }

M.WIDE, M.TALL = 16, 9
-- The stage keeps its shape on every screen and stands in the middle of it.
function M.fit(width: number, height: number): (number, number)
	local wide = math.min(width, height * M.WIDE / M.TALL)
	return wide, wide * M.TALL / M.WIDE
end
function M.ease(way: string, t: number): number
	t = math.clamp(t, 0, 1)
	if way == "soft" then
		return t * t * (3 - 2 * t)
	elseif way == "snap" then
		return 1 - (1 - t) ^ 4
	elseif way == "drop" then
		-- Falls, bounces once and lies still.
		return if t < 0.7 then (t / 0.7) ^ 2 else 1 - 0.12 * math.sin((t - 0.7) / 0.3 * math.pi)
	end
	return t
end
-- Where a move is. Loading moves follow the share that is done, others the clock.
-- Repeated pieces start one after the other.
function M.value(m: Move, share: number, now: number, nth: number, of: number): number
	local late = if of > 1 then m.each * (nth - 1) / (of - 1) else 0
	if m.again > 0 then
		local t = (now / m.again - late) % 1
		return m.from + (m.to - m.from) * M.ease(m.way, 1 - math.abs(t * 2 - 1))
	end
	local long = math.max(0.001, (m.till - m.at) * (1 - m.each))
	local begin = m.at + (m.till - m.at) * late
	return m.from + (m.to - m.from) * M.ease(m.way, (share - begin) / long)
end
-- A board whose letters turn over until the right ones stand there.
local wheel = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
function M.flap(text: string, share: number, now: number): string
	local out = {}
	local n = utf8.len(text) or #text
	local i = 0
	for _, code in utf8.codes(text) do
		i += 1
		local letter = utf8.char(code)
		if letter == " " or share >= i / n then
			table.insert(out, letter)
		elseif share > (i - 5) / n then
			local k = (math.floor(now * 22) * 7 + i * 13) % #wheel + 1
			table.insert(out, wheel:sub(k, k))
		else
			table.insert(out, " ")
		end
	end
	return table.concat(out)
end
-- Names in braces become what they stand for.
function M.words(say: string, has: { [string]: string }): string
	return (say:gsub("{(%a+)}", function(name)
		return has[name] or ""
	end))
end
-- Place of a repeated piece: rows and columns with a gap.
function M.spot(nth: number, cols: number, x: number, y: number, dx: number, dy: number, uneven: number): (number, number)
	local c, r = (nth - 1) % cols, (nth - 1) // cols
	local a = math.sin(nth * 12.9898) * 43758.5453
	local b = math.sin(nth * 78.233) * 12543.123
	return x + c * dx + (a - math.floor(a) - 0.5) * uneven * dx, y + r * dy + (b - math.floor(b) - 0.5) * uneven * dy
end
return M
