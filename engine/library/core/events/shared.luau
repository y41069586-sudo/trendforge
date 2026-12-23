--!strict
local M = {}
export type Slot = { active: boolean, index: number, ends: number, starts: number }
-- The end of every cycle is an event. All servers read the same clock.
function M.at(now: number, every: number, length: number, count: number): Slot
	local cycle = every * 60
	local long = math.min(length, every - 1) * 60
	local turn = now // cycle
	local begin = turn * cycle + cycle - long
	return {
		active = now >= begin,
		index = turn % count + 1,
		ends = (turn + 1) * cycle,
		starts = begin,
	}
end
local words = { coins = "coins", luck = "luck", power = "training" }
function M.text(event: any): string
	return `{event.factor}x {words[event.effect]}`
end
function M.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	return string.format("%d:%02d", s // 60, s % 60)
end
return M
