return function(t: any)
	local S, p, cfg, V = t.it, t.p, t.cfg, t.roblox.Vector3
	t.bare()
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local broke = t.hear(S.Broke)
	assert(S:Tool(p), "Nobody has a tool to begin with")
	assert(not t.ask(p, "swing", {}), "It hits with an empty hand")
	assert(t.ask(p, "toolout", { on = true }), "The tool stays in the bag")
	local done = 0
	for _, kind in cfg.kinds do
		local best = nil
		for _, tool in cfg.tools do
			if tool.tier < kind.needs and tool.price <= 0 then
				t.ask(p, "tool", { key = tool.key })
				local weak = S:Add(kind.key, t.root(p).CFrame * t.roblox.CFrame.new(0, -3, -4))
				t.run(1)
				assert(not t.ask(p, "swing", {}), "A weak tool breaks " .. kind.key)
				weak:Destroy()
			end
			best = if tool.tier >= kind.needs and (not best or tool.power > best.power) then tool else best
		end
		assert(best, "No tool is strong enough for " .. kind.key)
		t.rich(p, best.price)
		assert(t.ask(p, "tool", { key = best.key }), "The tool cannot be had")
		t.run(6)
		t.go(p, V.new(300, 30, 300))
		local model = S:Add(kind.key, t.root(p).CFrame * t.roblox.CFrame.new(0, -3, -4))
		local n = broke.n
		for _ = 1, math.ceil(kind.health / best.power) + 2 do
			if broke.n == n then
				t.run(best.rest + 0.05)
				t.ask(p, "swing", {})
			end
		end
		assert(broke.n == n + 1 and broke.last[2] == kind.key and not model.Parent, kind.key .. " never breaks")
		if kind.back > 0 and kind.back < 120 then
			t.run(kind.back * 1.2 + 1)
			assert(model.Parent, kind.key .. " never comes back")
		end
		S.targets:Remove(model)
		model:Destroy()
		done += 1
	end
	return { broken = done }
end
