--!strict
local M = {}
function M.new(cfg: any, count: number, payout: ((number) -> number)?)
	local sink = count - (if cfg.upgrade then 1 else 0)
	local used: { [number]: boolean } = {}
	local score, batch, capacity, nextStop = 0, 0, 1, 2
	local function enabled(i: number): boolean
		if score >= cfg.goal or i < 1 or i > count or i % 1 ~= 0 then
			return false
		end
		if i == 1 then
			return batch == 0
		end
		if i > sink then
			return capacity == 1 and score >= 2 and batch == 0
		end
		if batch == 0 then
			return false
		end
		return not used[i] and (not cfg.required or i == nextStop)
	end
	local function advance(i: number): boolean
		if not enabled(i) then
			return false
		end
		if i == 1 then
			batch = capacity
		elseif i == sink then
			score = math.min(cfg.goal, score + (if payout then payout(batch) else batch))
			batch, nextStop = 0, 2
			table.clear(used)
		elseif i > sink then
			score -= 2
			capacity = 2
		else
			used[i] = true
			batch += 1
			nextStop += 1
		end
		return true
	end
	local function snapshot()
		return { score = score, batch = batch, capacity = capacity, done = score >= cfg.goal }
	end
	return { enabled = enabled, advance = advance, snapshot = snapshot, sink = sink }
end
-- Each supplier contributes once to a recipe. Only the ledger mutates coins.
function M.production(cfg: any, payout: (number) -> number, account: any)
	local held = { false, false }
	local stock, score, boosted = 0, 0, false
	local function enabled(i: number): boolean
		if score >= cfg.goal then
			return false
		end
		if i == 1 or i == 2 then
			return stock < 3 and not held[i]
		end
		if i == 3 then
			return stock < 3 and held[1] and held[2]
		end
		if i == 4 then
			return stock > 0
		end
		return i == 5 and not boosted and score >= cfg.upgradeCost
	end
	local function advance(i: number): boolean
		if not enabled(i) then
			return false
		end
		if i <= 2 then
			held[i] = true
		elseif i == 3 then
			held[1], held[2] = false, false
			stock += 1
		elseif i == 4 then
			local balance = account.sell("team", payout(stock))
			if balance < 0 then
				return false
			end
			score, stock = balance, 0
		else
			local balance = account.invest("team", cfg.upgradeCost)
			if balance < 0 then
				return false
			end
			score, boosted = balance, true
		end
		return true
	end
	local function snapshot()
		local offer = if stock > 0 then payout(stock) * (if boosted then 2 else 1) else 0
		return { score = score, done = score >= cfg.goal, batch = stock, boosted = boosted, offer = offer, first = held[1], second = held[2] }
	end
	return { enabled = enabled, advance = advance, snapshot = snapshot, sink = 4 }
end
return M
