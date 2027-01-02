--!strict
-- Energy and waiting times of powers.
local M = {}
export type State = { energy: number, at: number, ready: { [string]: number }, charge: { [string]: number } }
function M.new(most: number, now: number): State
	return { energy = most, at = now, ready = {}, charge = {} }
end
function M.energy(s: State, most: number, rate: number, now: number): number
	s.energy = math.min(most, s.energy + math.max(0, now - s.at) * rate)
	s.at = now
	return s.energy
end
--- Why it cannot be used: wait, energy, charge. Or nothing, then it is paid.
function M.use(s: State, power: any, most: number, rate: number, now: number): string?
	if now < (s.ready[power.key] or 0) - 0.05 then
		return "wait"
	end
	if power.charge > 0 and (s.charge[power.key] or 0) < power.charge then
		return "charge"
	end
	if M.energy(s, most, rate, now) < power.cost then
		return "energy"
	end
	s.energy -= power.cost
	s.charge[power.key] = 0
	s.ready[power.key] = now + power.cooldown
	return nil
end
return M
