--!strict
local M = {}
function M.options(node: any, flags: any)
	local choices = {}
	for _, c in node.choices do
		if not c.requires or flags[c.requires] then
			table.insert(choices, c)
		end
	end
	return choices
end
function M.choose(state: any, index: number, now: number)
	if now > state.expires then
		return false
	end
	local c = M.options(state.nodes[state.at], state.flags)[index]
	if not c or (c.next and not state.nodes[c.next]) then
		return false
	end
	if c.flag then
		state.flags[c.flag] = true
	end
	state.at = c.next
	return true, c.flag
end
return M
