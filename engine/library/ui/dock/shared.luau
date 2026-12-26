--!strict
local M = {}
-- Buttons side by side, from the right edge inwards. Low screens get a third
-- column, so the thumb on the jump button keeps its place.
function M.place(index: number, size: number, gap: number, columns: number): (number, number)
	local n = index - 1
	return -(n % columns) * (size + gap), (n // columns) * (size + gap)
end
function M.columns(height: number): number
	return if height < 500 then 3 else 2
end
-- Where the content of a window starts, below its heading.
M.top = { tag = 34, bar = 62, sheet = 64, brackets = 60, bare = 62, plain = 62 } :: { [string]: number }
return M
