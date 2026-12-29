--!strict
-- What a player normally earns first, so a scenario starts where it matters.
-- Used by the scenarios themselves and by the pictures of what they do.
return function(world: any, p: any, what: string, value: any)
	if what == "Find" then
		local pens = world.system("economy/collection")
		assert(pens.cfg.kinds[value], "There is no kind " .. tostring(value))
		pens:Carry(p, { kind = value })
	elseif what == "Owned" then
		assert(world.system("economy/collection"):Add(p, { kind = value }), "The pen took nothing")
	elseif what == "Power" then
		assert(world.system("player/training"):Add(p, value), "Power was not given")
	else
		local money = world.system("economy/currency")
		local before = p:GetAttribute(what)
		if money then
			money:Grant(p, what, value, function()
				return true
			end)
			assert((money:Balance(p, what) or 0) >= value, what .. " was not given")
		end
		-- Only coins show themselves. Everything else a game counts in an attribute.
		if p:GetAttribute(what) == before then
			assert(before == nil or type(before) == "number", what .. " is no count")
			p:SetAttribute(what, (before or 0) + value)
		end
	end
end
