--!strict
local M = {}
-- How visible something is, from the seconds since it last changed. Quiet games
-- show a value when it matters and give the view back afterwards.
function M.shown(presence: string, since: number, urgent: boolean?): number
	if presence == "none" then
		return 0
	end
	if presence ~= "quiet" or urgent then
		return 1
	end
	return math.clamp(1 - (since - 5) / 1.2, 0, 1)
end
-- Size of a swell. No motion in a silent game, a jump in a silly one.
function M.swell(motion: number, amount: number): number
	return 1 + (amount - 1) * motion * 2
end
function M.size(presence: string): number
	return if presence == "loud" then 1.18 elseif presence == "quiet" then 0.92 else 1
end
function M.words(text: string, caps: boolean): string
	return if caps then string.upper(text) else text
end
local function channel(v: number): number
	return if v <= 0.03928 then v / 12.92 else ((v + 0.055) / 1.055) ^ 2.4
end
-- Black or white, whichever reads better on a colour with these channels.
function M.light(r: number, g: number, b: number): boolean
	local l = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
	return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05
end
return M
