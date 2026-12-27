--!strict
-- What keys, switches and knobs do when somebody touches them. Pure numbers.
local M = {}

export type Row = { kind: string, step: number?, least: number?, most: number? }

-- A guarded key opens first and only then can be pressed.
function M.press(kind: string, open: boolean): (boolean, boolean)
	if kind == "guard" and not open then
		return false, true
	end
	return true, open
end
-- A knob moves in steps and stops at both ends.
function M.turn(value: number, way: number, step: number, least: number, most: number): number
	return math.clamp(math.round((value + way * step) / step) * step, least, most)
end
-- How far down a key is so long after it was pressed: quickly in, slowly out.
function M.dip(since: number): number
	if since < 0 or since > 0.32 then
		return 0
	elseif since < 0.06 then
		return since / 0.06
	elseif since < 0.12 then
		return 1
	end
	return 1 - (since - 0.12) / 0.2
end
-- A switch that snaps over its middle instead of gliding.
function M.snap(now: number, to: number, dt: number): number
	local far = to - now
	local speed = 7 + 16 * math.abs(now)
	return if math.abs(far) <= speed * dt then to else now + math.sign(far) * speed * dt
end
return M
