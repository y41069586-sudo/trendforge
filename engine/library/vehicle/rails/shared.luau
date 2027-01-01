--!strict
-- A track is a smooth line through points, cut into short straight pieces.
local M = {}
export type Track = { at: { Vector3 }, far: { number }, all: number, closed: boolean }
local function smooth(a: Vector3, b: Vector3, c: Vector3, d: Vector3, t: number): Vector3
	return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
end
--- A line through the points. Returns it and how far along it each point lies.
function M.track(points: { Vector3 }, closed: boolean): (Track, { number })
	local n = #points
	local at, far, marks = { points[1] }, { 0 }, { 0 }
	local function point(i: number): Vector3
		return points[if closed then (i - 1) % n + 1 else math.clamp(i, 1, n)]
	end
	for i = 1, if closed then n else n - 1 do
		local a, b, c, d = point(i - 1), point(i), point(i + 1), point(i + 2)
		local steps = math.max(2, math.ceil((c - b).Magnitude / 2))
		for k = 1, steps do
			local p = smooth(a, b, c, d, k / steps)
			table.insert(far, far[#far] + (p - at[#at]).Magnitude)
			table.insert(at, p)
		end
		marks[i + 1] = far[#far]
	end
	return { at = at, far = far, all = far[#far], closed = closed }, marks
end
--- The place and the direction after a way. A closed one goes on, an open one ends.
function M.on(t: Track, way: number): (Vector3, Vector3)
	way = if t.closed then way % t.all else math.clamp(way, 0, t.all)
	local low, high = 1, #t.far - 1
	while low < high do
		local i = (low + high + 1) // 2
		if t.far[i] <= way then
			low = i
		else
			high = i - 1
		end
	end
	local a, b = t.at[low], t.at[low + 1]
	local long = math.max(1e-6, t.far[low + 1] - t.far[low])
	return a:Lerp(b, (way - t.far[low]) / long), (b - a) / math.max(1e-6, (b - a).Magnitude)
end
--- How a car stands there: along the rails, leaning into the bend.
function M.pose(t: Track, way: number, v: number): CFrame
	local at = M.on(t, way)
	local _, before = M.on(t, way - 2)
	local _, after = M.on(t, way + 2)
	local look = before + after
	look = if look.Magnitude > 0.01 then look.Unit else after
	local bend = before:Cross(after).Y
	return CFrame.lookAt(at, at + look) * CFrame.Angles(0, 0, math.clamp(bend * v * 0.06, -0.6, 0.6))
end
--- Whether it lives from its height, like a coaster.
function M.drops(c: any): boolean
	return c.kind == "coaster"
end
--- Speed a moment later. rise is how steep it goes up, from -1 to 1.
function M.speed(kind: string, c: any, v: number, rise: number, left: number, dt: number): number
	if kind == "coaster" then
		v += (-rise * 62 - v * 0.035) * dt
		return math.clamp(v, c.least, c.most)
	end
	-- A train pulls slowly and brakes so that it stands right at its stop.
	local goal = math.min(c.speed, math.sqrt(math.max(0, 2 * 14 * left)) + 1)
	return v + math.clamp(goal - v, -60 * dt, 9 * dt)
end
--- The next stop from a way on in a direction, and how far it is.
function M.stop(stops: { number }, all: number, closed: boolean, way: number, side: number): (number?, number)
	local best, near = nil, math.huge
	for i, at in stops do
		local far = (at - way) * side
		if closed then
			far = far % all
			far = if far < 0.05 then all else far
		end
		if far > 0.05 and far < near then
			best, near = i, far
		end
	end
	return best, near
end
return M
