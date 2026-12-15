--!strict
local M = {}
function M.hour(cfg: any, t: number): number?
	return if cfg.daySeconds > 0 then (cfg.startHour + t * 24 / cfg.daySeconds) % 24 else nil
end
function M.enabled(on: boolean, untilTime: number, t: number): boolean
	return on and (t >= untilTime or math.sin(17 * t) + math.cos(7 * t) > -0.7)
end
return M
