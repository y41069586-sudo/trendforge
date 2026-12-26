--!strict
local M = {}
function M.change(d: any, key: string, n: number, factor: number, cfg: any, spend: boolean)
	if n <= 0 or n % 1 ~= 0 or not (factor >= 1 and factor <= cfg.maxFactor) then
		return false
	end
	d.wallet = d.wallet or {}
	local balance = (d.wallet[key] or 0) + (if spend then -n else math.floor(n * factor))
	if balance < 0 or balance > cfg.cap then
		return false
	end
	d.wallet[key] = balance
	return true
end
-- All sources multiply, up to a ceiling.
function M.factor(base: number, lists: { { [string]: number } }, most: number): number
	local total = base
	for _, list in lists do
		for _, factor in list do
			total *= factor
		end
	end
	return math.clamp(total, 1, most)
end
return M
