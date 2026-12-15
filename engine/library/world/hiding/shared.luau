--!strict
local M = {}
function M.enter(s: any, p: any, spot: any): boolean
	if s[p] or s[spot] then
		return false
	end
	s[p] = spot
	s[spot] = p
	return true
end
function M.leave(s: any, p: any)
	local spot = s[p]
	if spot then
		s[spot] = nil
		s[p] = nil
	end
	return spot
end
return M
