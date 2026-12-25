--!strict
local M = {}
-- How far the line is: quick at first, slower the longer it takes, and full only
-- when it is really done. Never backwards.
function M.share(t: number, long: number, done: number?): number
	local wait = 1 - math.exp(-2.4 * t / math.max(0.5, long))
	local open = math.min(0.9, wait)
	if done then
		return math.min(1, open + (1 - open) * math.clamp(done / 0.35, 0, 1))
	end
	return open
end
-- Letters shown so far of a line that writes itself.
function M.typed(text: string, t: number, speed: number): number
	return math.clamp(math.floor(t * speed), 0, #text)
end
function M.pick(list: { any }, n: number): any
	return if #list > 0 then list[(n - 1) % #list + 1] else nil
end
return M
