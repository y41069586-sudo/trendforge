--!strict
local M = {}
function M.gain(cfg: any, priority: number): number
	return cfg.volume * (if priority > 0 then cfg.duck else 1)
end
return M
