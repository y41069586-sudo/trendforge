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
return M
