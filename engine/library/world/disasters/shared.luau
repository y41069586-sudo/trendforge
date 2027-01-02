--!strict
local M = {}
--- How high a surface stands: up quickly, a while on top, down again.
function M.level(share: number): number
	if share < 0.45 then
		return math.sin(math.clamp(share, 0, 1) / 0.45 * math.pi / 2)
	end
	return if share < 0.8 then 1 else math.clamp((1 - share) / 0.2, 0, 1)
end
--- Where a whirl is after some seconds, seen from the middle. The same on the server and on every device.
function M.whirl(seed: number, t: number, radius: number): Vector3
	return Vector3.new(math.sin(t * 0.31 + seed), 0, math.cos(t * 0.23 + seed * 1.7)) * radius * 0.75
end
--- Which way a wave goes, one of eight, and how far it is from the middle.
function M.wave(seed: number, share: number, radius: number): (Vector3, number)
	local turn = math.floor(seed * 8) / 8 * math.pi * 2
	return Vector3.new(math.sin(turn), 0, math.cos(turn)), (share * 2 - 1) * radius
end
--- How high the wave is at its two ends and in between: it builds up and runs out.
function M.crest(share: number): number
	return math.clamp(math.min(share, 1 - share) / 0.12, 0, 1)
end
--- Draws the next one, not the same twice in a row when there is another.
function M.next(kinds: { any }, before: string?, roll: number): any
	local all, one = 0, nil
	local many = #kinds > 1
	for _, k in kinds do
		all += if many and k.key == before then 0 else k.weight
	end
	local at = roll * all
	for _, k in kinds do
		if not (many and k.key == before) and k.weight > 0 then
			one = k
			at -= k.weight
			if at < 0 then
				break
			end
		end
	end
	return one
end
return M
