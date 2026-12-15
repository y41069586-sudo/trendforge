--!strict
local M = {}
function M.take(s: any, cfg: any, now: number): boolean
	if (s.count or 0) >= cfg.limit or now < (s.nextAt or 0) then
		return false
	end
	s.count = (s.count or 0) + 1
	s.nextAt = now + cfg.cooldown
	return true
end
return M
