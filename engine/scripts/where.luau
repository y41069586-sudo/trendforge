--!strict
-- Finds the part a step of a scenario names. Used by the scenarios themselves
-- and by the pictures of what they do.
return function(world: any, rooms: { any }, people: { [string]: any })
	local map = world.workspace:FindFirstChild("Map")
	return function(name: string): any
		local node = world.workspace
		local start = if map and not name:match("^Workspace/") then map else world.workspace
		node = start
		for piece in name:gsub("^Workspace/", ""):gmatch("[^/]+") do
			local role, who = piece:match("^(%l+)@(.+)$")
			if role then
				-- Areas by role, so a scenario fits on every map: sell@1, pen@Ann.
				local nth, found = tonumber(who), nil
				for _, room in rooms do
					if room.area and room.area.role == role and not found then
						if nth then
							nth -= 1
							found = if nth == 0 then room.id else nil
						elseif world.system("economy/collection"):Owner(room.id) == people[who] then
							found = room.id
						end
					end
				end
				piece = assert(found, "There is no " .. piece)
			elseif people[piece] then
				node = people[piece].Character
				continue
			else
				-- Code names what belongs to somebody after them: Catch_Ann.
				local before, owner = piece:match("^(.+_)([^_]+)$")
				if owner and people[owner] then
					piece = before .. people[owner].Name
				end
			end
			node = node and node:FindFirstChild(piece)
		end
		assert(node, "There is no " .. name .. " in the running game")
		if not node:IsA("BasePart") then
			node = node:FindFirstChild("Waypoint") or node:FindFirstChild("Floor") or node:FindFirstChildWhichIsA("BasePart", true)
		end
		return node
	end
end
