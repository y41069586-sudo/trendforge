--!strict
local M = {}
function M.new(cap: number)
	local members: { [string]: string } = {}
	local progress: { [string]: number } = {}
	local revision = 0
	local party = {}
	function party.set(id: string, status: string): boolean
		if status == "join" and not members[id] then
			status = "alive"
		elseif status == "join" or not members[id] then
			return false
		end
		if status == "leave" then
			members[id] = nil
		elseif status == "alive" or status == "down" or status == "spectating" then
			local count = 0
			for key, v in members do
				if key ~= id and v ~= "spectating" then
					count += 1
				end
			end
			if status ~= "spectating" and count >= cap then
				status = "spectating"
			end
			if status == members[id] then
				return false
			end
			members[id] = status
		else
			return false
		end
		revision += 1
		return true
	end
	function party.advance(key: string, count: number)
		assert(count > 0 and count < math.huge, "invalid progress")
		progress[key] = (progress[key] or 0) + count
		revision += 1
	end
	function party.snapshot()
		return { revision = revision, members = table.clone(members), progress = table.clone(progress) }
	end
	return party
end
return M
