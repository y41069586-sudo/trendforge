--!strict
local M = {}
function M.scripted(mode: string)
	return mode == "overhead" or mode == "fixed" or mode == "vehicle"
end
function M.valid(mode: string, arg: any)
	if mode == "vehicle" or mode == "fixed" then
		return arg ~= nil
	end
	return mode == "default" or mode == "first" or mode == "shoulder" or mode == "overhead"
end
return M
