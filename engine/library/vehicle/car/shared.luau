--!strict
local M = {}
function M.drive(speed: number, gas: number, steer: number, cfg: any)
	return math.clamp((gas * cfg.speed - speed) * 3, -60, 60), -steer * cfg.turn * math.clamp(speed / 12, -1, 1)
end
function M.inputs(row: any, now: number, driver: any)
	if row and row.driver == driver and now - row.at < 0.7 then
		return row.input
	end
	return { gas = 0, turn = 0, pitch = 0 }
end
return M
