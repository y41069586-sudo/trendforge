--!strict
local M = {}
function M.drive(speed: number, gas: number, steer: number, cfg: any)
	return math.clamp((gas * cfg.speed - speed) * 3, -60, 60), -steer * cfg.turn * math.clamp(speed / 12, -1, 1)
end
-- Weight: an engine needs time to pull and a wheel to turn, letting go and
-- braking work faster. Moves from now towards wanted.
function M.ease(now: number, wanted: number, rate: number, dt: number): number
	local quick = if wanted == 0 or now * wanted < 0 then 2 else 1
	return now + math.clamp(wanted - now, -rate * quick * dt, rate * quick * dt)
end
function M.inputs(row: any, now: number, driver: any)
	if row and row.driver == driver and now - row.at < 0.7 then
		return row.input
	end
	return { gas = 0, turn = 0, pitch = 0 }
end
--- The settings as the driver tuned them: TuneSpeed and TuneTurn of the player, set by vehicle/tuning.
function M.tuned(cfg: any, speed: number?, turn: number?): any
	return if speed or turn then { speed = cfg.speed * (speed or 1), turn = cfg.turn * (turn or 1) } else cfg
end
return M
