--!strict
local M = {}
--- The result of the stars somebody got. Few votes pull towards the middle, so one
--- friend with five stars does not beat ten honest judges.
function M.score(votes: { number }, stars: number): number
	local sum = (stars + 1) / 2
	local n = 1
	for _, v in votes do
		sum += v
		n += 1
	end
	return math.floor(sum / n * 100 + 0.5) / 100
end
--- Whoever gives everybody the same lowest vote only harms: such votes do not count.
function M.fair(given: { number }): boolean
	if #given < 3 then
		return true
	end
	for _, v in given do
		if v > 1 then
			return true
		end
	end
	return false
end
return M
