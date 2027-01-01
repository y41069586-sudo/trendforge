--!strict
-- Blows with a rhythm: whoever keeps it gets a stronger last one.
local M = {}
export type State = { ready: number, last: number, chain: number, guard: number }
function M.new(): State
	return { ready = 0, last = -9, chain = 0, guard = -9 }
end
--- Which blow of the row this is, or nil while the arm is still on its way.
function M.swing(s: State, w: any, now: number): number?
	if now < s.ready then
		return nil
	end
	s.chain = if now - s.last <= w.pace + 0.6 then s.chain % w.combo + 1 else 1
	s.last = now
	s.ready = now + w.pace
	return s.chain
end
--- Is somebody in the arc in front?
function M.within(from: Vector3, look: Vector3, at: Vector3, radius: number, reach: number, degrees: number): boolean
	local way = (at - from) * Vector3.new(1, 0, 1)
	if math.abs(at.Y - from.Y) > reach + radius then
		return false
	end
	local far = way.Magnitude
	if far - radius > reach then
		return false
	end
	if far < radius + 0.5 then
		return true
	end
	local ahead = (look * Vector3.new(1, 0, 1)).Unit
	local off = math.deg(math.acos(math.clamp(way.Unit:Dot(ahead), -1, 1)))
	return off <= degrees / 2 + math.deg(math.atan(radius / far))
end
--- What a raised guard does: parried in the first moment, then less, nothing from behind.
function M.guard(s: State, look: Vector3, from: Vector3, now: number, parry: number): string
	if s.guard < 0 or look:Dot(from) < 0.1 then
		return "open"
	end
	return if now - s.guard <= parry then "parry" else "block"
end
return M
