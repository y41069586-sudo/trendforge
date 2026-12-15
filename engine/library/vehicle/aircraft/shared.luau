--!strict
local M = {}
function M.forces(speed: number, gas: number, pitch: number, ground: boolean, c: any)
	local ratio = math.clamp(speed / c.takeoff, 0, 1.3)
	local lift = math.min(1, ratio ^ 2) * (1 + pitch * 0.25)
	if ground and (pitch <= 0 or ratio < 1) then
		lift = math.min(0.65, lift)
	end
	return lift,
		math.max(0, gas) * 55
			- 55 * (speed / c.speed) ^ 2
			+ (if ground and gas < 0 then -math.min(speed * 4, 80) else 0)
end
function M.phase(speed: number, ground: boolean, vy: number, c: any)
	if ground then
		return if speed >= c.takeoff then "rotation" else "taxi"
	end
	return if vy > 2 then "climb" elseif vy < -2 then "descent" else "cruise"
end
return M
