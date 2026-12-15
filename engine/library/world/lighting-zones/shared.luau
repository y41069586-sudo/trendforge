--!strict
local M = {}
function M.hour(cfg: any, t: number): number?
	return if cfg.daySeconds > 0 then (cfg.startHour + t * 24 / cfg.daySeconds) % 24 else nil
end
function M.enabled(on: boolean, untilTime: number, t: number): boolean
	return on and (t >= untilTime or math.sin(17 * t) + math.cos(7 * t) > -0.7)
end
-- True when a point sits inside the bright core of any lamp that is on.
-- Each lamp: { enabled, distance (to the point), radius }.
function M.lit(lamps: { any }): boolean
	for _, l in lamps do
		if l.enabled and l.distance <= l.radius * 0.8 then
			return true
		end
	end
	return false
end
return M
