--!strict
local M = {}
export type Goal = { stat: string, count: number, coins: number, label: string }
-- Named after its content, so a changed list never hands out a goal twice.
function M.id(goal: Goal): string
	return goal.stat .. string.format("%d", goal.count)
end
function M.value(d: any, waiting: { [string]: number }?, stat: string): number
	return ((d.stats and d.stats[stat]) or 0) + ((waiting and waiting[stat]) or 0)
end
function M.add(d: any, waiting: { [string]: number }): boolean
	d.stats = d.stats or {}
	for stat, n in waiting do
		d.stats[stat] = (d.stats[stat] or 0) + n
	end
	return true
end
function M.claim(d: any, goal: Goal): boolean
	d.claimed = d.claimed or {}
	local id = M.id(goal)
	if d.claimed[id] or M.value(d, nil, goal.stat) < goal.count then
		return false
	end
	d.claimed[id] = true
	return true
end
-- Which gift is next. A missed day starts again from the first.
function M.gift(d: any, today: number, days: number): (number, boolean)
	local last = d.gift
	if not last then
		return 1, true
	end
	if last.day >= today then
		return (last.streak - 1) % days + 1, false
	end
	return if last.day == today - 1 then last.streak % days + 1 else 1, true
end
function M.take(d: any, today: number, days: number): boolean
	local _, ready = M.gift(d, today, days)
	if not ready then
		return false
	end
	local last = d.gift
	d.gift = { day = today, streak = if last and last.day == today - 1 then last.streak + 1 else 1 }
	return true
end
function M.clean(text: string): string
	return (string.upper(text):gsub("[^%w]", ""))
end
function M.redeem(d: any, code: string): boolean
	d.codes = d.codes or {}
	if d.codes[code] then
		return false
	end
	d.codes[code] = true
	return true
end
return M
