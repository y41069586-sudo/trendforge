--!strict
local M = {}
--- Seconds something has grown by now. cell: grown until the time at, wet until the time wet.
function M.grown(cell: any, now: number, dry: number): number
	local since = math.max(0, now - cell.at)
	local wet = math.clamp((cell.wet or 0) - cell.at, 0, since)
	return cell.grown + wet + (since - wet) * dry
end
--- Seconds of the clock until that many are grown.
function M.left(cell: any, now: number, dry: number, whole: number): number
	local need = whole - M.grown(cell, now, dry)
	if need <= 0 then
		return 0
	end
	local wet = math.max(0, (cell.wet or 0) - now)
	if need <= wet then
		return need
	end
	return if dry > 0 then wet + (need - wet) / dry else math.huge
end
--- Which of n looks it has: the last one only when it is ripe.
function M.stage(grown: number, whole: number, n: number): number
	if grown >= whole or n <= 1 then
		return n
	end
	return math.clamp(1 + math.floor(grown / whole * (n - 1)), 1, n - 1)
end
--- Where the i-th place lies, seen from the middle of its plot.
function M.place(i: number, columns: number, rows: number, gap: number): Vector3
	return Vector3.new(((i - 1) % columns - (columns - 1) / 2) * gap, 0, ((i - 1) // columns - (rows - 1) / 2) * gap)
end
--- Draws a rare one or nothing, luck makes each more likely.
function M.variant(list: { any }, luck: number, roll: number): any
	local at = 0
	for _, one in list do
		at += math.min(1, one.chance * luck)
		if roll < at then
			return one
		end
	end
	return nil
end
return M
