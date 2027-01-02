--!strict
-- A test player in a hiding place does what the screen says: they hold their breath
-- while something is near and take a new one before the old one is used up.
-- Whoever has a screen of their own presses the key there, `client` belongs to `me`.
return function(world: any, hiding: any, client: any?, me: any?): (any) -> ()
	local on: { [any]: boolean } = {}
	return function(p: any)
		local air = p:GetAttribute("Breath")
		local want = false
		if hiding and hiding:Hidden(p) and air then
			want = if on[p] then air > 0.12 else air > 0.7
		end
		if (on[p] == true) ~= want then
			on[p] = want
			if client and p == me then
				-- Outside the key means jumping again.
				if client.bindings.HoldBreath then
					client.press("HoldBreath", not want)
				end
			else
				world.tell(p, "hold-breath", { on = want })
			end
		end
	end
end
