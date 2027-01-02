return function(t: any)
	local S, used, held = t.mine, 0, {}
	local a = S:Slot({ id = "Aa", name = "Boom", icon = "bolt", order = 0, use = function(down)
		used += if down then 1 else 0
	end })
	local b = S:Slot({ id = "Bb", name = "Sword", icon = "sword", order = 0, pick = true, use = function(on)
		table.insert(held, on)
	end })
	t.client.press("Slot1")
	t.client.press("Slot1", true)
	assert(used == 1, "The key does nothing")
	a:Cool(1)
	t.client.press("Slot1")
	assert(used == 1, "It works before it is ready")
	t.run(1.1)
	t.client.press("Slot1")
	assert(used == 2, "It is never ready again")
	t.client.press("Slot2")
	assert(S:Chosen() == "Bb" and held[1] == true, "It is not in the hand")
	b:Count(3)
	assert(b.frame.Many.Text == "3", "The number is not shown")
	b:Remove()
	assert(held[2] == false and S:Chosen() == nil, "Something that is gone stays in the hand")
	a:Remove()
	-- Other blocks may take or leave a slot of their own meanwhile.
	for _, slot in S:Slots() do
		assert(slot ~= a and slot ~= b, "A slot stays behind")
	end
	assert(not a.frame.Parent and not b.frame.Parent, "A slot is still on the screen")
end
