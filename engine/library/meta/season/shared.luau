--!strict
local M = {}
--- "2027-03-31" as seconds, the whole last day counts. Nil without a date.
function M.ends(text: string): number?
	local y, m, d = string.match(text, "^(%d%d%d%d)%-(%d%d)%-(%d%d)$")
	if not y then
		return nil
	end
	return os.time({ year = tonumber(y) :: number, month = tonumber(m) :: number, day = tonumber(d) :: number, hour = 0 }) + 86400
end
--- Reached level and the points towards the next one.
function M.level(points: number, per: number, most: number): (number, number)
	local level = math.min(most, points // per)
	return level, if level >= most then per else points - level * per
end
return M
