--!strict
-- Every obstacle is a function of the time, so all devices and the server see the same.
local M = {}
export type Pose = { at: CFrame, on: boolean, warn: number }
--- Where an obstacle is at a time and whether it bites. warn goes from 0 to 1 before it does.
function M.pose(o: any, home: CFrame, now: number): Pose
	local t = (now + o.offset) / math.max(0.1, o.period)
	local share = t % 1
	if o.kind == "spin" then
		return { at = home * CFrame.Angles(0, t * math.pi * 2, 0), on = true, warn = 0 }
	elseif o.kind == "swing" then
		local a = math.sin(t * math.pi * 2) * math.rad(o.reach)
		return { at = home * CFrame.new(0, o.size.Y, 0) * CFrame.Angles(0, 0, a) * CFrame.new(0, -o.size.Y, 0), on = true, warn = 0 }
	elseif o.kind == "slide" then
		return { at = home * CFrame.new(math.sin(t * math.pi * 2) * o.reach, 0, 0), on = true, warn = 0 }
	elseif o.kind == "crush" then
		-- Waits above, trembles, falls, lies, goes up.
		local high = if share < 0.5 then 1 elseif share < 0.58 then 1 - ((share - 0.5) / 0.08) ^ 2 elseif share < 0.7 then 0 else (share - 0.7) / 0.3
		return { at = home * CFrame.new(0, high * o.reach, 0), on = share >= 0.5 and share < 0.62, warn = math.clamp((share - 0.3) / 0.2, 0, 1) * (if share < 0.5 then 1 else 0) }
	elseif o.kind == "spikes" or o.kind == "laser" then
		local on = share >= 0.5
		return { at = home * CFrame.new(0, if o.kind == "spikes" and not on then -o.size.Y * 0.92 else 0, 0), on = on, warn = if on then 0 else math.clamp((share - 0.3) / 0.2, 0, 1) }
	elseif o.kind == "vanish" then
		-- A floor that is there and not there. It never bites.
		return { at = home, on = share < 0.6, warn = if share < 0.6 then math.clamp((share - 0.4) / 0.2, 0, 1) else 0 }
	end
	return { at = home, on = true, warn = 0 }
end
--- Does a body of this radius touch the box?
function M.touches(at: CFrame, size: Vector3, body: Vector3, radius: number): boolean
	local p = at:PointToObjectSpace(body) - Vector3.new(0, size.Y / 2, 0)
	local d = Vector3.new(math.max(0, math.abs(p.X) - size.X / 2), math.max(0, math.abs(p.Y) - size.Y / 2), math.max(0, math.abs(p.Z) - size.Z / 2))
	return d.Magnitude <= radius
end
return M
