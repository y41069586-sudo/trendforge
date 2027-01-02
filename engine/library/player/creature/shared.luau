--!strict
-- How a body that is no person walks: many legs in step, fins, wings, a tail.
local M = {}
export type Limb = { name: string, from: number, to: number, x: number, y: number, z: number }

function M.find(kinds: { any }, name: string): any
	for _, k in kinds do
		if k.name == name then
			return k
		end
	end
	return nil
end
-- Which legs step together. Six legs stand on three at a time, four on two across,
-- so neighbours on one side and the two of a pair are never in the air at once.
function M.beats(names: { string }): { number }
	local out: { number } = {}
	local count: { [string]: number } = {}
	for i, name in names do
		out[i] = 0
		if name:match("^Leg") or name:match("^Arm") then
			local side = name:sub(-1)
			count[side] = (count[side] or 0) + 1
			out[i] = (count[side] + (if side == "L" then 1 else 0)) % 2
		end
	end
	return out
end
-- Turn of one limb in degrees: around the side, up, and along the body.
-- `step` is the way walked in steps, `fast` 0 (stands) to 1, `up` 0 to 1 how far
-- the front limbs are raised to hold something.
function M.turn(name: string, beat: number, step: number, fast: number, up: number, now: number): (number, number, number)
	local side = if name:sub(-1) == "L" then -1 else 1
	local group = if name:match("[LR]$") then name:sub(1, -2) else name
	local round = step * math.pi * 2 + beat * math.pi
	if group == "Arm" and up > 0 then
		return 150 * up + math.sin(now * 9) * 2 * up, 0, 0
	elseif group == "Leg" or group == "Arm" then
		-- Forward in the air, back on the ground.
		local go = math.sin(round) * 26 * fast
		local lift = math.max(0, math.cos(round)) * 16 * fast
		return 0, go * side, lift * side
	elseif group == "Wing" or group == "Fin" then
		return 0, side * (12 + math.sin(now * (4 + 10 * fast)) * (14 + 18 * fast)), 0
	elseif group == "Feeler" then
		return math.sin(now * 2.3 + side) * 9 - 8 * fast, math.sin(now * 1.7 + side * 2) * 10, 0
	elseif group == "Head" then
		return math.sin(now * 1.3) * 3, if fast > 0.2 then 0 else math.sin(now * 0.7) * 12, 0
	elseif group == "Tail" then
		return math.sin(step * math.pi * 4) * 5 * fast, math.sin(now * (2 + 4 * fast)) * (5 + 9 * fast), 0
	end
	return 0, 0, 0
end
-- How far one looks through one's own body. far is the way from the view to it,
-- reach how far its longest leg stands out. Steps, so not every frame changes it.
function M.clear(far: number, reach: number): number
	local near, open = math.max(1.6, reach * 1.1), math.max(3.2, reach * 2)
	return math.round(math.clamp((open - far) / (open - near), 0, 1) * 10) / 10
end
-- Studs from the middle of the body of an avatar down to the ground it stands on.
function M.ground(hip: number, body: number): number
	return hip + body / 2
end
return M
