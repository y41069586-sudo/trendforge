--!strict
local M = {}
--- A need after seconds: it drains by itself, faster when running, and a place fills it.
function M.drain(have: number, seconds: number, perMinute: number, hard: number, fill: number): number
	return math.clamp(have - perMinute / 60 * seconds * hard + fill * seconds, 0, 100)
end
--- How badly somebody is off: 0 fine, 1 low, 2 empty.
function M.state(have: number, low: number): number
	return if have <= 0 then 2 elseif have <= low then 1 else 0
end
return M
