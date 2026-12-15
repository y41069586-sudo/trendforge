--!strict
local M = {}
function M.new(limit: number)
	local used = {}
	local count = 0
	return {
		full = function()
			return count >= limit
		end,
		add = function(obj: any, key: string)
			if count >= limit or used[obj] then
				return false
			end
			count += 1
			used[obj] = key
			return true
		end,
		remove = function(obj: any)
			local key = used[obj]
			if key then
				count -= 1
				used[obj] = nil
			end
			return key
		end,
	}
end
return M
