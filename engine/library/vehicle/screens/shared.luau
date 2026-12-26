--!strict
-- The sums behind the screens. No Roblox services, tested with Lune.
local M = {}
-- Where the line between earth and sky lies: middle in pixels from the middle of
-- the picture and its turn. Nose up lowers it, right wing down turns it left.
function M.horizon(pitch: number, roll: number, k: number): (number, number, number)
	local turn = -roll
	local t = math.rad(turn)
	return -math.sin(t) * pitch * k, math.cos(t) * pitch * k, turn
end
-- A point beside that line: `up` degrees above it, `along` pixels to the right.
function M.rung(pitch: number, roll: number, up: number, along: number, k: number): (number, number)
	local t = math.rad(-roll)
	local down = (pitch - up) * k
	return -math.sin(t) * down + math.cos(t) * along, math.cos(t) * down + math.sin(t) * along
end
-- Values of a tape and how far each stands above the middle, in steps.
function M.tape(value: number, step: number, i: number, count: number): (number, number)
	local base = math.floor(value / step + 0.5) * step
	local own = base + (i - (count + 1) / 2) * step
	return own, (own - value) / step
end
-- Smallest range of the map that still shows a place.
function M.range(far: number): number
	for _, r in { 1500, 3000, 6000, 12000, 24000 } do
		if far <= r * 0.86 then
			return r
		end
	end
	return 48000
end
-- From the vehicle to a place, ahead is up. Returns shares of the range, right and up.
function M.place(ahead: number, right: number, heading: number, range: number): (number, number)
	local t = math.rad(heading)
	return (right * math.cos(t) - ahead * math.sin(t)) / range, (ahead * math.cos(t) + right * math.sin(t)) / range
end
function M.compass(degrees: number): number
	return math.floor(degrees + 0.5) % 360
end
local points = { [0] = "N", [90] = "E", [180] = "S", [270] = "W" }
function M.rose(degrees: number): string
	local d = M.compass(degrees)
	return points[d] or tostring(d // 10)
end
-- Seconds as a clock, dashes if it never gets there.
function M.clock(seconds: number): string
	if seconds ~= seconds or seconds < 0 or seconds > 5999 then
		return "--:--"
	end
	return string.format("%02d:%02d", seconds // 60, seconds % 60)
end
return M
