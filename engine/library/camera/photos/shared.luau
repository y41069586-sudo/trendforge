--!strict
local M = {}
--- Stars of something in a picture, 1 to 3, nil when it is not in it. fov is the height of the view in
--- degrees, wide its width over its height, size how big the thing is.
function M.judge(eye: Vector3, look: Vector3, fov: number, wide: number, at: Vector3, size: number): number?
	local rel = at - eye
	local way = look.Unit
	local deep = rel:Dot(way)
	if deep < 0.5 then
		return nil
	end
	local right = way:Cross(Vector3.new(0, 1, 0))
	right = if right.Magnitude > 0.001 then right.Unit else Vector3.new(1, 0, 0)
	local up = right:Cross(way)
	local half = math.tan(math.rad(fov) / 2) * deep
	local x, y = math.abs(rel:Dot(right)) / (half * wide), math.abs(rel:Dot(up)) / half
	if x > 0.95 or y > 0.95 then
		return nil
	end
	local share, off = size / 2 / half, math.max(x, y)
	if share >= 0.25 and off < 0.4 then
		return 3
	elseif share >= 0.1 and off < 0.75 then
		return 2
	end
	return if share >= 0.03 then 1 else nil
end
--- Which two remembered moments a time lies between, and how far. frames are {at}, oldest first.
function M.between(frames: { any }, at: number): (number, number, number)
	local low, high = 1, #frames
	while low < high do
		local i = (low + high + 1) // 2
		if frames[i].at <= at then
			low = i
		else
			high = i - 1
		end
	end
	local next = math.min(#frames, low + 1)
	local long = frames[next].at - frames[low].at
	return low, next, if long > 0 then math.clamp((at - frames[low].at) / long, 0, 1) else 0
end
--- Where a replay is seen from: around a place that looks some way.
function M.eye(side: string, at: Vector3, look: Vector3, share: number): Vector3
	local flat = Vector3.new(look.X, 0, look.Z)
	local way = if flat.Magnitude > 0.01 then flat.Unit else Vector3.new(0, 0, -1)
	local right = way:Cross(Vector3.new(0, 1, 0))
	if side == "front" then
		return at + way * 13 + Vector3.new(0, 3, 0)
	elseif side == "side" then
		return at + right * 15 + Vector3.new(0, 4, 0)
	elseif side == "above" then
		return at - way * 4 + Vector3.new(0, 24, 0)
	end
	local a = -0.9 + share * 1.8
	return at + (way * math.cos(a) + right * math.sin(a)) * 14 + Vector3.new(0, 5, 0)
end
return M
