--!strict
local M = {}

-- Whether a move from a to b, both in the axes of a gate, passes through it.
-- Fast vehicles cross a thin gate between two samples, so the segment counts.
function M.crossed(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, h: number, d: number)
	if math.abs(bx) <= w / 2 and math.abs(by) <= h / 2 and math.abs(bz) <= d / 2 then
		return true
	end
	if (az < 0) == (bz < 0) or (bx - ax) ^ 2 + (by - ay) ^ 2 + (bz - az) ^ 2 > 120 ^ 2 then
		return false
	end
	local t = az / (az - bz)
	return math.abs(ax + (bx - ax) * t) <= w / 2 and math.abs(ay + (by - ay) * t) <= h / 2
end

function M.new(gates: number, closed: boolean, laps: number)
	return { gates = gates, closed = closed, laps = laps, next = 1, lap = 0, last = 0 }
end

-- Advances only on the expected gate. Passing the first gate before the second
-- restarts the clock, so a slow start does not spoil a run.
function M.pass(run: any, gate: number, now: number): string?
	if gate == 1 and (run.next == 2 or not run.started) and run.lap <= 1 then
		run.started, run.next, run.lap, run.last = now, 2, 1, 1
		return "start"
	end
	if not run.started or gate ~= run.next then
		return nil
	end
	run.last = gate
	local ending = if run.closed then 1 else run.gates
	if gate ~= ending then
		run.next = gate % run.gates + 1
		return "gate"
	end
	if run.closed and run.lap < run.laps then
		run.lap += 1
		run.next = 2
		return "lap"
	end
	run.seconds = now - run.started
	run.started, run.next, run.lap = nil, 1, 0
	return "finish"
end

function M.clock(seconds: number): string
	return string.format("%d:%04.1f", seconds // 60, seconds % 60)
end

return M
