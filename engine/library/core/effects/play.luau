return function(t: any)
	-- A round of another block may hold them still just now.
	t.bare()
	local S, p, h = t.it, t.p, t.human(t.p)
	local walk, began, ended = h.WalkSpeed, t.hear(t.it.Began), t.hear(t.it.Ended)
	-- Gear or a class may be worn all the time in the same game.
	local worn, full = S:Factor(p, "speed"), h.MaxHealth
	S:Give(p, "slow", 1)
	assert(math.abs(h.WalkSpeed - walk * 0.6) < 0.01, "Slow does not slow")
	S:Bonus(p, "boots", { speed = 2 })
	assert(math.abs(h.WalkSpeed - walk * 1.2) < 0.01, "A bonus and an effect do not multiply")
	t.run(1.4)
	assert(ended.n == 1 and not S:Has(p, "slow"), "An effect never ends")
	S:Bonus(p, "boots", nil)
	t.run(0.2)
	assert(math.abs(h.WalkSpeed - walk) < 0.01, "The speed is not as before: " .. h.WalkSpeed)
	-- Somebody else makes them faster meanwhile, that stays.
	S:Give(p, "haste", 1)
	h.WalkSpeed = walk * 2
	t.run(1.4)
	assert(math.abs(h.WalkSpeed - walk * 2 * worn) < 0.01, "A speed set by others is lost")
	S:Give(p, "burn", 3, t.q)
	t.run(2.2)
	assert(h.Health < full and h.Health > full - 20, "Burning does not hurt, or too much: " .. h.Health)
	assert(p:GetAttribute("Effects"), "The device hears nothing of it")
	S:Give(p, "immune", 2)
	assert(not S:Give(p, "stun"), "Immune and stunned")
	S:Clear(p)
	assert(not S:Has(p, "burn") and S:Has(p, "immune"), "Clearing takes the wrong ones")
	S:Give(p, "big", 20)
	assert(p.Character:GetScale() > 1.5, "Huge is not huge")
	t.die(p)
	assert(math.abs(p.Character:GetScale() - 1) < 0.01 and not S:Has(p, "big"), "A new body keeps an old effect")
	return { began = began.n }
end
