--!strict
local M = {}
--- Where a ball flies: ahead where one looks, higher the harder it is hit.
function M.shot(look: Vector3, power: number, charge: number, lift: number): Vector3
	local flat = Vector3.new(look.X, 0, look.Z)
	local way = if flat.Magnitude > 0.01 then flat.Unit else Vector3.new(0, 0, -1)
	local v = power * (0.35 + 0.65 * math.clamp(charge, 0, 1))
	local up = math.clamp(lift + math.max(0, look.Y), 0, 1.5)
	return (way + Vector3.new(0, up, 0)).Unit * v
end
--- Whether the way from one point to the next goes through a box. Fast balls jump over thin ones.
function M.through(box: CFrame, size: Vector3, from: Vector3, to: Vector3): boolean
	local a, b = box:PointToObjectSpace(from), box:PointToObjectSpace(to)
	local way = b - a
	local near = 0
	local far = 1
	for _, axis in { "X", "Y", "Z" } do
		local p: number, d: number = (a :: any)[axis], (way :: any)[axis]
		local half: number = (size :: any)[axis] / 2
		if math.abs(d) < 1e-6 then
			if math.abs(p) > half then
				return false
			end
		else
			local t1 = (-half - p) / d
			local t2 = (half - p) / d
			near = math.max(near, math.min(t1, t2))
			far = math.min(far, math.max(t1, t2))
			if near > far then
				return false
			end
		end
	end
	return true
end
--- The team with fewer players; with equal numbers the one that is behind.
function M.join(counts: { number }, scores: { number }): number
	local best = 1
	for i in counts do
		if counts[i] < counts[best] or (counts[i] == counts[best] and scores[i] < scores[best]) then
			best = i
		end
	end
	return best
end
return M
