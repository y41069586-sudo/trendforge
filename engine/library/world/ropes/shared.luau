--!strict
local M = {}
--- Points of a rope that hangs between two ends.
function M.hang(a: Vector3, b: Vector3, length: number, n: number): { Vector3 }
	local straight = (b - a).Magnitude
	local sag = math.sqrt(math.max(0, length * length - straight * straight)) * 0.5
	local out = {}
	for i = 0, n do
		local s = i / n
		table.insert(out, a:Lerp(b, s) - Vector3.new(0, sag * 4 * s * (1 - s), 0))
	end
	return out
end
--- Keeps a body on its rope: takes away what goes outward and pulls it back.
function M.hold(at: Vector3, v: Vector3, anchor: Vector3, length: number): Vector3
	local way = at - anchor
	local d = way.Magnitude
	if d <= length or d < 0.01 then
		return v
	end
	local out = way / d
	local off = v:Dot(out)
	return v - out * math.max(0, off) - out * math.min(40, (d - length) * 8)
end
--- How far along a line somebody is, from 0 to 1, and where that is.
function M.along(a: Vector3, b: Vector3, at: Vector3): (number, Vector3)
	local way = b - a
	local s = math.clamp((at - a):Dot(way) / math.max(0.01, way:Dot(way)), 0, 1)
	return s, a + way * s
end
return M
