--!strict
local M = {}
--- What somebody may turn into: free or owned ones, and not while hands are full of it.
function M.may(kind: any, own: { [string]: boolean }, level: number, rest: number): string?
	if rest > 0 then
		return "rest"
	elseif level < kind.level then
		return "level"
	elseif kind.price > 0 and not own[kind.key] then
		return "price"
	end
	return nil
end
return M
