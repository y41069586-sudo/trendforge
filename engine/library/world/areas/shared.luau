--!strict
local M = {}
function M.capacity(level: number, cfg: any): number
	return cfg.bag + level * cfg.bagStep
end
function M.bagPrice(level: number, cfg: any): number
	return math.ceil(cfg.bagPrice * 1.6 ^ level)
end
function M.unlockPrice(index: number, cfg: any): number
	return cfg.unlockPrice * 3 ^ (index - 1)
end
-- Adds what fits. Returns the new load and how much was taken.
function M.take(load: number, amount: number, capacity: number): (number, number)
	local taken = math.max(0, math.min(amount, capacity - load))
	return load + taken, taken
end
function M.stage(level: number, levels: number, stages: number): number
	return 1 + math.floor((math.max(1, level) - 1) / math.max(1, levels - 1) * (stages - 1) + 1e-6)
end
-- One clear next step from what a player has.
function M.goal(s: any): (string, string)
	if s.collect then
		if s.sell and s.load >= s.capacity then
			return "Sell your " .. s.resource, "Your bag is full. Go to " .. s.sell
		end
		if s.unlock and s.coins >= s.unlockPrice then
			return "Open " .. s.unlock, "You can afford it now"
		end
		if s.shop and s.coins >= s.bagPrice then
			return "Buy a bigger bag", "Sold at " .. s.shop
		end
		local hint = if s.unlock then `{s.unlock} costs {s.unlockPrice} coins` else "Sell them for coins"
		return `Collect {s.resource} ({s.load}/{s.capacity})`, hint
	end
	if s.plot then
		if not s.owned then
			return "Claim a free plot", "Step on the green pad"
		end
		return "Upgrade your building", "It earns coins while you play"
	end
	return "", ""
end
return M
