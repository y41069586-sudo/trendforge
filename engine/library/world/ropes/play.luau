return function(t: any)
	local S, p, q, cfg, V = t.it, t.p, t.q, t.cfg, t.roblox.Vector3
	local root = t.root(p)
	local grabbed, left = t.hear(S.Grabbed), t.hear(S.Left)
	for _, r in cfg.ropes do
		local grip = t.world.workspace:FindFirstChild("Grab_" .. r.key, true)
		assert(grip, "Nobody can hold on to " .. r.key)
		t.world.move(p, grip.Position + V.new(0, 0, 1))
		root.AssemblyLinearVelocity = V.zero
		assert(t.world.use(p, grip) and p:GetAttribute("Rope") == r.key, r.key .. " cannot be grabbed")
		t.human(p).MoveDirection = V.new(0, 0, -1)
		t.run(0.5)
		assert(root.AssemblyLinearVelocity.Magnitude > 1, r.key .. " moves nobody")
		t.human(p).MoveDirection = V.zero
		if r.kind == "zip" then
			t.world.move(p, S.kit:Spot(r.to).Position + V.new(0, r.low, 0))
			t.run(0.3)
			assert(not p:GetAttribute("Rope"), "The line never ends")
		else
			assert(t.ask(p, "letrope", {}) and not p:GetAttribute("Rope"), "Nobody lets go")
		end
		root.AssemblyLinearVelocity = V.zero
		t.go(p, t.spawn.Position)
	end
	S:Tie(p, q, 10)
	t.world.move(q, root.Position + V.new(0, 0, 30))
	t.run(0.3)
	assert(root.AssemblyLinearVelocity.Z > 5, "The rope between two holds nobody")
	S:Tie(p, nil)
	root.AssemblyLinearVelocity = V.zero
	t.run(0.3)
	assert(root.AssemblyLinearVelocity.Magnitude < 1, "Free and still pulled")
	return { grabbed = grabbed.n, left = left.n }
end
