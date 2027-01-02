--!strict
-- How far something has moved is computed from the time it was switched, so every
-- device sees the same and nothing is sent while it runs.
local M = {}
--- "3-5,8" is 3, 4, 5 and 8.
function M.parts(text: string): { number }
	local out = {}
	for piece in text:gmatch("[^,%s]+") do
		local from, to = piece:match("^(%d+)%-(%d+)$")
		local one = tonumber(from or piece)
		assert(one, "Bad parts " .. text)
		for i = one, tonumber(to or piece) :: number do
			table.insert(out, i)
		end
	end
	return out
end
--- Seconds of full speed since it was switched: it runs up and runs down over ramp seconds.
function M.ran(had: number, on: boolean, since: number, ramp: number): number
	local t = math.max(0, since)
	if ramp <= 0 then
		return had + (if on then t else 0)
	end
	if on then
		return had + (if t < ramp then t * t / (2 * ramp) else t - ramp / 2)
	end
	local s = math.min(t, ramp)
	return had + s - s * s / (2 * ramp)
end
--- 0 to 1 for what opens: how open it is, smooth at both ends.
function M.open(had: number, on: boolean, since: number, seconds: number): number
	local way = math.clamp(since / math.max(0.05, seconds), 0, 1)
	local s = math.clamp(had + (if on then way else -way), 0, 1)
	return s
end
local function smooth(s: number): number
	return s * s * (3 - 2 * s)
end
--- Where a movement has brought its parts, seen from the model. ran counts seconds of
--- running, open how far it has opened.
function M.move(move: any, ran: number, open: number): CFrame
	local axis = Vector3.new(move.axis[1], move.axis[2], move.axis[3])
	axis = if axis.Magnitude > 0 then axis.Unit else Vector3.yAxis
	local pivot = CFrame.new(move.pivot[1], move.pivot[2], move.pivot[3])
	local s = ran / move.seconds + move.phase
	local kind = move.kind
	if kind == "turn" then
		return pivot * CFrame.fromAxisAngle(axis, (s % 1) * math.pi * 2 * (if move.amount < 0 then -1 else 1)) * pivot:Inverse()
	elseif kind == "swing" then
		return pivot * CFrame.fromAxisAngle(axis, math.sin(s * math.pi * 2) * math.rad(move.amount)) * pivot:Inverse()
	elseif kind == "pump" then
		return CFrame.new(axis * ((1 - math.cos(s * math.pi * 2)) / 2 * move.amount))
	elseif kind == "shake" then
		return CFrame.new(axis * (math.sin(s * 37) * math.sin(s * 23) * move.amount))
	elseif kind == "open" then
		return pivot * CFrame.fromAxisAngle(axis, smooth(open) * math.rad(move.amount)) * pivot:Inverse()
	elseif kind == "slide" then
		return CFrame.new(axis * (smooth(open) * move.amount))
	end
	return CFrame.new()
end
--- Whether a light that blinks is on.
function M.lit(move: any, ran: number): boolean
	return (ran / move.seconds + move.phase) % 1 < 0.5
end
function M.opens(kind: string): boolean
	return kind == "slide" or kind == "open"
end
--- All it needs run. A circle of needs never runs.
function M.runs(key: string, on: (string) -> boolean, needs: (string) -> { string }, seen: { [string]: boolean }?): boolean
	local met = seen or {}
	if met[key] or not on(key) then
		return false
	end
	met[key] = true
	for _, other in needs(key) do
		if not M.runs(other, on, needs, table.clone(met)) then
			return false
		end
	end
	return true
end
return M
