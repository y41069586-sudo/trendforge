--!strict
local M = {}
--- Speed in the air: where one looks or steers, up and down by keys, smooth.
function M.steer(v: Vector3, look: Vector3, move: Vector3, rise: number, speed: number, dt: number): Vector3
	local ahead = Vector3.new(look.X, 0, look.Z)
	ahead = if ahead.Magnitude > 0.01 then ahead.Unit else Vector3.zAxis
	local way = Vector3.new(move.X, 0, move.Z)
	-- Flying where one looks: looking down and steering ahead goes down.
	local along = way:Dot(ahead)
	way += Vector3.new(0, along * look.Y + rise, 0)
	local goal = if way.Magnitude > 1 then way.Unit * speed else way * speed
	return v:Lerp(goal, 1 - math.exp(-dt * 5))
end
--- Fuel after seconds in the air or on the ground.
function M.fuel(have: number, seconds: number, flying: boolean, most: number, refill: number): number
	return math.clamp(have + (if flying then -seconds else seconds * refill), 0, most)
end
return M
