return function(t: any)
	local S, p, cfg = t.it, t.p, t.cfg
	t.run(0.5)
	local fell, rose = t.hear(S.Fell), t.hear(S.Rose)
	local character, motors = p.Character, {}
	if not character:FindFirstChildWhichIsA("Motor6D", true) then
		-- The rebuilt body of the test server has no joints, a real one has these.
		for name in S.rules.limits do
			local limb = t.world.internal.env.Instance.new("Part")
			limb.Name = "Limb" .. name
			limb.Parent = character
			local motor = t.world.internal.env.Instance.new("Motor6D")
			motor.Name, motor.Part0, motor.Part1 = name, t.root(p), limb
			motor.Parent = limb
		end
	end
	for _, one in character:GetDescendants() do
		if one:IsA("Motor6D") then
			table.insert(motors, one)
		end
	end
	assert(S:Fall(p, 1, t.roblox.Vector3.new(0, 30, 0)) and S:Down(p) and fell.n == 1, "Nobody goes down")
	local loose = 0
	for _, one in motors do
		loose += if one.Enabled == false then 1 else 0
	end
	assert(loose >= 10 and character:FindFirstChild("Limp", true), "The joints stay stiff: " .. loose)
	assert(not t.ask(p, "limp", { on = false }), "Somebody knocked over just gets up")
	t.run(1.5)
	assert(not S:Down(p) and rose.n == 1 and not character:FindFirstChild("Limp", true), "Nobody gets up")
	for _, one in motors do
		assert(one.Enabled ~= false, "A joint stays loose")
	end
	if cfg.free then
		assert(t.ask(p, "limp", { on = true }) and S:Down(p) and t.ask(p, "limp", { on = false }) and not S:Down(p), "Letting oneself fall does not work")
	end
	if cfg.height > 0 then
		assert(not t.ask(p, "landed", { height = cfg.height - 1 }), "A small jump knocks over")
		assert(t.ask(p, "landed", { height = cfg.height + 1 }) and S:Down(p), "A deep fall does nothing")
	end
	t.die(p)
	assert(not S:Down(p), "A new body is limp")
	return { fell = fell.n }
end
