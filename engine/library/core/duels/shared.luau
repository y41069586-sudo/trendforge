--!strict
local M = {}
--- Rounds somebody needs: best of 5 is 3.
function M.needs(best: number): number
	return best // 2 + 1
end
--- The side that has won by these points, or nil.
function M.winner(points: { number }, best: number): number?
	for side, n in points do
		if n >= M.needs(best) then
			return side
		end
	end
	return nil
end
--- Both sides of a place are full enough to begin.
function M.ready(a: number, b: number, size: number): boolean
	return a >= 1 and b >= 1 and a == b and a <= size
end
return M
