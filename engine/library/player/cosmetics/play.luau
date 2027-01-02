return function(t: any)
	local S, p = t.it, t.p
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local bought = 0
	for _, item in t.cfg.items do
		if item.price > 0 and item.pass == "" and item.level <= 1 and item.stat == "" and not item.found then
			local coins = t.coins(p)
			if coins < item.price then
				assert(not t.ask(p, "looktake", { key = item.key }), "It is free without coins")
			end
			t.rich(p, item.price)
			coins = t.coins(p)
			assert(t.ask(p, "looktake", { key = item.key }) and t.coins(p) == coins - item.price, item.key .. " cannot be bought")
			assert(not t.ask(p, "looktake", { key = item.key }), "It is paid twice")
			bought += 1
		else
			S:Give(p, item.key)
		end
		if t.saved(p).looks.on[item.kind] ~= item.key then
			assert(t.ask(p, "lookon", { key = item.key }), "It cannot be worn")
		end
		t.run(0.2)
		local function seen(): boolean
			local c = p.Character
			if item.kind == "trail" then
				return c.PrimaryPart:FindFirstChild("LookTrail") ~= nil
			elseif item.kind == "aura" then
				return c:GetAttribute("Aura") == item.element
			elseif item.kind == "title" then
				return string.find(p:GetAttribute("Titles") or "", item.name, 1, true) ~= nil
			end
			return item.model == "" or c:FindFirstChild("Look" .. item.kind) ~= nil
		end
		assert(seen(), item.key .. " cannot be seen")
		t.die(p)
		assert(seen(), item.key .. " is gone with a new body")
		assert(t.ask(p, "lookon", { key = item.key }) and not seen(), item.key .. " cannot be taken off")
	end
	assert(not t.ask(t.q, "lookon", { key = t.cfg.items[1].key }), "Somebody wears what is not theirs")
	return { bought = bought }
end
