--!strict
local M = {}
function M.quote(d: any, cfg: any)
	local level = d.level or 1
	-- Keep the bonus useful for the shop without collapsing the whole upgrade curve.
	local bonus = math.min(d.rebirth or 0, cfg.bonusLevels or 12)
	local production = math.floor(cfg.base * level * (1 + bonus * 0.25))
	local price = math.ceil(cfg.base * 5 * 2 ^ (level - 1) * (1 + bonus * 0.2))
	return production, price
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
