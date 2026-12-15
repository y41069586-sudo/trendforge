--!strict
local M = {}
-- lit: the target stands in a lamp or shines a flashlight. crouch shrinks the
-- distance at which an unlit target is noticed.
function M.sees(distance: number, dot: number, clear: boolean, lit: boolean, r: number, crouch: boolean?): boolean
	local reach = if lit then 1.4 elseif crouch then 0.45 else 0.65
	return clear and dot >= 0.5 and distance <= r * reach
end
-- A player who hides while being chased is not invisible: the agent keeps
-- the spot for `memory` seconds and pulls them out when it gets close.
function M.hunt(s: any, player: any, wasChased: boolean, distance: number, t: number, cfg: any): string
	if wasChased then
		s.hunted = player
		s.huntUntil = t + cfg.memory
	end
	if s.hunted ~= player or t > (s.huntUntil or 0) then
		return "ignore"
	end
	if distance < 5 then
		s.hunted = nil
		return "expose"
	end
	return "track"
end
function M.step(s: any, target: any, pos: any, noise: any, t: number, cfg: any): string
	if target then
		if target ~= s.target then
			s.warn = t + cfg.notice
		end
		s.target = target
		s.last = pos
		s.untilTime = t + cfg.memory
		return if t < s.warn then "warning" else "chase"
	end
	s.target = nil
	if noise then
		s.last = noise
		s.untilTime = t + cfg.memory
	end
	if t < (s.untilTime or 0) then
		return "search"
	end
	s.last = nil
	return "patrol"
end
return M
