--!strict
local M = {}
function M.quote(d: any, cfg: any)
	local level = d.level or 1
	return cfg.base * level * ((d.rebirth or 0) + 1), cfg.base * 5 * 2 ^ (level - 1)
end
function M.advance(d: any, cfg: any, reset: boolean)
	local level = d.level or 1
	if reset ~= (level >= cfg.levels) then
		return false
	end
	if reset then
		d.rebirth = (d.rebirth or 0) + 1
		d.level = 1
	else
		d.level = level + 1
	end
	return true
end
return M
