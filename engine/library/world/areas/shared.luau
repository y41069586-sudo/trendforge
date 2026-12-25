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
-- One clear next step from what a player has, and the kind of place it is at.
function M.goal(s: any): (string, string, string)
	if s.collect then
		if s.sell and s.load >= s.capacity then
			return "Sell your " .. s.resource, "Your bag is full. Go to " .. s.sell, "sell"
		end
		-- A plot of one's own is what the coins are for. When something can be done
		-- there it comes first, otherwise nobody learns that it exists.
		if s.plot and s.plot.ready then
			return s.plot.title, s.plot.hint, "plot"
		end
		if s.unlock and s.coins >= s.unlockPrice then
			return "Open " .. s.unlock, "You can afford it now", "unlock"
		end
		-- A bag for a third of what comes next pays back, a dearer one only delays it.
		local dear = if s.plot and s.plot.price then s.plot.price elseif s.unlock then s.unlockPrice else math.huge
		if s.shop and s.coins >= s.bagPrice and s.bagPrice * 3 <= dear then
			return "Buy a bigger bag", "Sold at " .. s.shop, "shop"
		end
		local hint = if s.plot and s.plot.price
			then (if s.plot.hint:match("^Next up") then `{s.plot.hint}, {s.plot.price} coins` else `The next step on your plot costs {s.plot.price} coins`)
			elseif s.unlock then `{s.unlock} costs {s.unlockPrice} coins` else "Sell them for coins"
		return `Collect {s.resource} ({s.load}/{s.capacity})`, hint, "collect"
	end
	if s.plot then
		return s.plot.title, s.plot.hint, "plot"
	end
	return "", "", ""
end
return M
