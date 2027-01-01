return function(t: any)
	local V = t.roblox.Vector3
	local at = t.root(t.p).Position
	local home = t.world.workspace:FindFirstChild("Elements")
	for _, kind in { "burst", "bolt", "beam", "field" } do
		local before = #home:GetChildren()
		t.it:Show(kind, "fire", { at = at, to = at + V.new(0, 0, -20), size = 2, seconds = 1 })
		t.run(0.05)
		assert(#home:GetChildren() > before, kind .. " draws nothing")
	end
	t.run(3)
	assert(#home:GetChildren() == 0, "Effects pile up in the world")
	local root = t.root(t.q)
	t.it:Aura(t.q.Character, "ice")
	t.run(0.1)
	assert(root:FindFirstChild("Element"), "No aura")
	t.it:Aura(t.q.Character, nil)
	t.run(0.1)
	assert(not root:FindFirstChild("Element"), "The aura stays")
end
