--!strict
local M = {}
export type Job = { from: number, to: number, goods: string, distance: number, away: boolean, limit: number? }
-- The strip a job leads to: the next one in turn, or back to the only one.
function M.target(from: number, strips: number): number
	return from % strips + 1
end
-- New goods come one by one, so the tenth flight still brings something new.
local steps = { 0, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56 }
function M.known(done: number, goods: number): number
	local n = 1
	while n < math.min(goods, #steps) and done >= steps[n + 1] do
		n += 1
	end
	return n
end
-- Every third flight from the fourth on is in a hurry. Late still pays, in time doubles it.
function M.limit(done: number, distance: number, speed: number): number?
	return if done >= 3 and done % 3 == 0 then math.ceil((35 + distance / math.max(1, speed) * 1.6) / 5) * 5 else nil
end
function M.job(from: number, strips: number, done: number, distance: number, cargo: { string }, speed: number?): Job
	local known = M.known(done, #cargo)
	-- What was just learned flies first.
	local fresh = done > 0 and known > M.known(done - 1, #cargo)
	return {
		from = from,
		to = M.target(from, strips),
		goods = cargo[if fresh then known else done % known + 1],
		distance = distance,
		away = false,
		limit = if speed then M.limit(done, distance, speed) else nil,
	}
end
-- The rank after so many flights, the flights inside it and what it takes.
function M.rank(done: number, ranks: { string }): (number, number, number?)
	local left = done
	for i = 1, #ranks - 1 do
		if left < i + 1 then
			return i, left, i + 1
		end
		left -= i + 1
	end
	return #ranks, left, nil
end
-- A round trip only counts after the plane really left the field.
function M.arrived(job: Job, strip: number?, safe: boolean): (boolean, string?)
	if strip ~= job.to or (job.from == job.to and not job.away) then
		return false, nil
	end
	return safe, if safe then nil else "rough"
end
function M.pay(distance: number, cfg: any, rank: number?, intime: boolean?): number
	local plain = cfg.base + math.floor(distance / 100) * cfg.perHundred
	return math.floor(plain * (1 + ((rank or 1) - 1) * 0.25) * (if intime then 2 else 1))
end
-- One line about what to do right now.
function M.hint(phase: string, speed: number, left: number, takeoff: number): string
	if phase == "taxi" then
		return `Hold Go. Climb works from speed {takeoff}, you have {math.floor(speed)}`
	elseif phase == "rotation" then
		return "Fast enough. Hold Climb"
	elseif left > 260 then
		return `{math.floor(left * 0.28)} m to go`
	end
	return "Let go of Go, sink slowly and touch down on the strip"
end
return M
