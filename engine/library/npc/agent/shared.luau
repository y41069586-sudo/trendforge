--!strict
local M = {}
function M.sees(distance: number, dot: number, clear: boolean, lit: boolean, r: number): boolean
	return clear and dot >= 0.5 and distance <= r * (if lit then 1.4 else 0.65)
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
