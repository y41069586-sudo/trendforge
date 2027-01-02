--!strict
local M = {}
function M.quote(d: any, cfg: any)
	local level = d.level or 1
	-- Keep the bonus useful for the shop without collapsing the whole upgrade curve.
	local bonus = math.min(d.rebirth or 0, cfg.bonusLevels or 12)
	local production = math.floor(cfg.base * level * (1 + bonus * 0.25))
	local price = math.ceil(cfg.base * 5 * 1.9 ^ (level - 1) * (1 + bonus * 0.2))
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
-- What an owner should do next and which pad it happens at.
function M.goal(d: any, owned: boolean, coins: number, cfg: any): (string, string, string)
	if not owned then
		return "Claim a free plot", "Use the green pad", "claim"
	end
	local production, price = M.quote(d, cfg)
	local next = cfg.steps and cfg.steps[d.level or 1]
	if coins < price then
		local reason = if next then `Next up: {next}` else `Your plot makes {production} coins on its own`
		return `Earn {price} coins ({math.floor(coins)}/{price})`, reason, ""
	end
	if (d.level or 1) >= cfg.levels then
		return "Start over with a bonus", "Rebirth is ready on your plot", "rebirth"
	end
	return "Buy " .. (next or "the next upgrade"), "You can afford it now", "upgrade"
end
return M
