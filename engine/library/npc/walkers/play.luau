return function(t: any)
	local S, V = t.it, t.roblox.Vector3
	t.bare()
	local at = t.root(t.p).Position
	local came = 0
	local w = S:Add({ model = "Table", at = at + V.new(0, 0, -6), speed = 10, health = 40, name = "Walker" })
	S:Go(w, at + V.new(12, 0, -6), nil, function()
		came += 1
	end)
	t.run(0.6)
	assert(w.at.X > at.X + 2 and w.at.X < at.X + 12, "It does not walk at its speed")
	t.run(1.5)
	assert(came == 1 and not S:Walking(w), "It never arrives, or twice")
	local bodies = t.world.workspace:FindFirstChild("Bodies"):GetChildren()
	local drawn = nil
	for _, b in bodies do
		drawn = if b.Name == "Walker" then b else drawn
	end
	assert(drawn and (drawn:GetPivot().Position - w.at).Magnitude < 4, "The device draws it somewhere else")
	local effects = t.server("core/effects")
	effects:Give(w.model, "frozen", 1)
	S:Go(w, at)
	local before = w.at
	t.run(0.5)
	assert((w.at - before).Magnitude < 0.1, "Frozen and walking")
	t.run(1)
	assert((w.at - before).Magnitude > 1, "It stays frozen")
	local targets = t.server("core/targets")
	local _, fell = targets:Hurt(w.model, 60, { by = t.p })
	assert(fell, "It cannot be beaten")
	S:Remove(w, true)
	t.run(1.3)
	-- Guests and helpers of the same game may walk on.
	assert(not w.model.Parent and not table.find(S:List(), w), "It is never gone")
end
