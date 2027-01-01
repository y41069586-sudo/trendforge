return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local turned = t.hear(S.Turned)
	local head = p.Character:FindFirstChild("Head")
	for _, k in cfg.kinds do
		if k.level > 1 then
			continue
		end
		if k.price > 0 then
			assert(not t.ask(p, "disguise", { key = k.key }) or t.coins(p) >= 0, "It is free")
			t.rich(p, k.price)
		end
		assert(t.ask(p, "disguise", { key = k.key }) and S:As(p) == k.key, "Nobody turns into " .. k.key)
		local model = p.Character:FindFirstChild("Disguise")
		assert(model and head.Transparency == 1, "One still sees the person")
		assert((model:GetPivot().Position - t.root(p).Position).Magnitude < 8, "The shape stands somewhere else")
		assert(t.ask(p, "disguise", { key = "" }) and head.Transparency == 0 and not p.Character:FindFirstChild("Disguise"), "The person does not come back")
		t.run(cfg.rest + 0.1)
	end
	S:Turn(p, cfg.kinds[1].key)
	t.die(p)
	assert(not S:As(p) and p.Character:FindFirstChild("Head").Transparency == 0, "A new body is still hidden")
	return { turned = turned.n }
end
