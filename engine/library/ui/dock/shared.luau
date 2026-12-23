--!strict
local M = {}
-- Icons are drawn from small bricks, so nothing has to be uploaded.
M.icons = {
	shop = { "..####..", ".#....#.", "########", "########", "########", "########", "########", ".######." },
	book = { "###..###", "#######.", "#.####.#", "#.####.#", "#.####.#", "#.####.#", "########", "...##..." },
	gift = { ".##..##.", "..####..", "########", "########", "........", ".##..##.", ".##..##.", ".##..##." },
	trade = { "....##..", "########", "########", "....##..", "..##....", "########", "########", "..##...." },
	star = { "...##...", "...##...", "########", ".######.", "..####..", ".######.", ".##..##.", "##....##" },
	clock = { "..####..", ".#.##.#.", "#..##..#", "#..##..#", "#..####.", "#......#", ".#....#.", "..####.." },
	gear = { ".#.##.#.", "########", ".##..##.", "##....##", "##....##", ".##..##.", "########", ".#.##.#." },
} :: { [string]: { string } }
export type Run = { x: number, y: number, w: number }
-- Neighbouring bricks of a line become one piece.
function M.runs(name: string): { Run }
	local out: { Run } = {}
	for y, line in M.icons[name] or M.icons.star do
		local from: number? = nil
		for x = 1, 9 do
			local on = x <= 8 and string.sub(line, x, x) == "#"
			if on and not from then
				from = x
			elseif not on and from then
				table.insert(out, { x = from - 1, y = y - 1, w = x - from })
				from = nil
			end
		end
	end
	return out
end
-- Two buttons side by side, from the right edge inwards.
function M.place(index: number, size: number, gap: number): (number, number)
	local n = index - 1
	return -(n % 2) * (size + gap), (n // 2) * (size + gap)
end
return M
