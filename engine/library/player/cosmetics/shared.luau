--!strict
local M = {}
--- Why one cannot have it yet: owned, level, pass, goal, price. Nil when it can be taken now.
function M.why(item: any, state: any): string?
	if state.own[item.key] then
		return "owned"
	elseif item.pass ~= "" then
		return if state.passes[item.pass] then nil else "pass"
	elseif item.level > 0 and state.level < item.level then
		return "level"
	elseif item.stat ~= "" and (state.stats[item.stat] or 0) < item.goal then
		return "goal"
	elseif item.found then
		return "found"
	elseif state.coins < item.price then
		return "price"
	end
	return nil
end
return M
