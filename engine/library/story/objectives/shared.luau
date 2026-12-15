--!strict
local M = {}
function M.new(steps: any)
	assert(#steps > 0, "empty story")
	local state: any = { index = 1, done = 0, steps = steps }
	function state.record(key: string)
		local row = steps[state.index]
		if not row or key ~= row.key then
			return false
		end
		state.done += 1
		if state.done >= (row.count or 1) then
			state.done = 0
			state.index += 1
		end
		return true
	end
	return state
end
return M
