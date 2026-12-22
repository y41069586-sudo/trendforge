--!strict
local M = {}
export type Job = { from: number, to: number, goods: string, distance: number, away: boolean }
-- The strip a job leads to: the next one in turn, or back to the only one.
function M.target(from: number, strips: number): number
	return from % strips + 1
end
function M.job(from: number, strips: number, done: number, distance: number, cargo: { string }): Job
	return {
		from = from,
		to = M.target(from, strips),
		goods = cargo[done % #cargo + 1],
		distance = distance,
		away = false,
	}
end
-- A round trip only counts after the plane really left the field.
function M.arrived(job: Job, strip: number?, safe: boolean): (boolean, string?)
	if strip ~= job.to or (job.from == job.to and not job.away) then
		return false, nil
	end
	return safe, if safe then nil else "rough"
end
function M.pay(distance: number, cfg: any): number
	return cfg.base + math.floor(distance / 100) * cfg.perHundred
end
-- One line about what to do right now.
function M.hint(phase: string, speed: number, left: number, takeoff: number): string
	if phase == "taxi" then
		return `Hold Go. Climb works from speed {takeoff}, you have {math.floor(speed)}`
	elseif phase == "rotation" then
		return "Fast enough. Hold Climb"
	elseif left > 260 then
		return `{math.floor(left)} studs to go`
	end
	return "Let go of Go, sink slowly and touch down on the strip"
end
return M
