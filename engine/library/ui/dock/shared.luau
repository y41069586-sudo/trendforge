--!strict
local M = {}
-- Buttons side by side, from the right edge inwards. Low screens get a third
-- column, so the thumb on the jump button keeps its place.
function M.place(index: number, size: number, gap: number, columns: number): (number, number)
	local n = index - 1
	return -(n % columns) * (size + gap), (n // columns) * (size + gap)
end
-- The jump button and a finger's width around it, measured from the first column.
M.jump = 82
function M.columns(height: number): number
	return if height < 500 then 3 else 2
end
-- One place for each button, a wide one takes two next to each other. When the
-- rows below `top` are full, more columns open instead of leaving the screen.
-- Near the edge the columns end at `thumb`, below it Roblox puts its jump button.
function M.arrange(wide: { boolean }, height: number, top: number, size: number, gap: number, thumb: number?): { { x: number, y: number } }
	local rows = math.max(1, (height - top) // (size + gap))
	local columns = M.columns(height)
	while true do
		local spots, n = {}, 0
		for _, double in wide do
			if double and n % columns == columns - 1 then
				n += 1
			end
			while thumb and (n % columns) * (size + gap) < M.jump and top + (n // columns) * (size + gap) + size > thumb do
				n += 1
			end
			n += if double then 2 else 1
			local x, y = M.place(if double then n - 1 else n, size, gap, columns)
			table.insert(spots, { x = x, y = y })
		end
		if math.ceil(n / columns) <= rows or columns >= 2 * #wide then
			return spots
		end
		columns += 1
	end
end
-- Where the content of a window starts, below its heading.
M.top = { tag = 34, bar = 62, sheet = 64, brackets = 60, bare = 62, plain = 62 } :: { [string]: number }
return M
