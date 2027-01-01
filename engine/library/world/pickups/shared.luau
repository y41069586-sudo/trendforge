--!strict
local M = {}
--- Where the i-th of n lies, seen from the middle of its field. roll gives two numbers from 0 to 1.
function M.place(form: string, i: number, n: number, radius: number, turn: number, roll: (number) -> number): Vector3
	local way = CFrame.Angles(0, math.rad(turn), 0)
	local at = Vector3.zero
	if form == "ring" then
		local a = (i - 1) / n * math.pi * 2
		at = Vector3.new(math.cos(a), 0, math.sin(a)) * radius
	elseif form == "line" then
		at = Vector3.new(0, 0, if n > 1 then (i - 1) / (n - 1) * 2 * radius - radius else 0)
	elseif form == "arc" then
		-- A bow one jumps along, highest in the middle.
		local s = if n > 1 then (i - 1) / (n - 1) else 0.5
		at = Vector3.new(0, math.sin(s * math.pi) * radius * 0.6, s * 2 * radius - radius)
	elseif form == "grid" then
		local side = math.ceil(math.sqrt(n))
		local gap = if side > 1 then 2 * radius / (side - 1) else 0
		at = Vector3.new(((i - 1) % side) * gap - radius, 0, ((i - 1) // side) * gap - radius)
	else
		local a = roll(1) * math.pi * 2
		at = Vector3.new(math.cos(a), 0, math.sin(a)) * radius * math.sqrt(roll(2))
	end
	return way * at
end
--- How often in a row: one more when the last one is not long ago.
function M.streak(had: number, last: number, now: number, hold: number): number
	return if now - last <= hold then had + 1 else 1
end
--- What a streak multiplies.
function M.factor(streak: number, per: number, most: number): number
	return 1 + per * math.min(most, math.max(0, streak - 1))
end
return M
