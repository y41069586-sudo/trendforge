--!strict
local M = {}
--- Can this class be taken now: free ones, bought ones, and only from its level on.
function M.open(class: any, own: { [string]: boolean }, level: number): string?
	if level < class.level then
		return "level"
	elseif class.price > 0 and not own[class.key] then
		return "price"
	end
	return nil
end
--- Who may still join a class with a limit in a server.
function M.room(class: any, used: number): boolean
	return class.most <= 0 or used < class.most
end
return M
