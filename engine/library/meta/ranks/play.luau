return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil and t.saved(q) ~= nil
	end)
	local up = t.hear(S.Promoted)
	local a, b = S:Rating(p), S:Rating(q)
	S:Match({ p }, { q })
	local first = S:Rating(p) - a
	assert(first > 0 and S:Rating(q) <= b, "Winning changes nothing")
	local top = cfg.divisions[#cfg.divisions].from
	for _ = 1, 400 do
		if S:Rating(p) >= top or S:Rating(p) >= a + 300 then
			break
		end
		S:Match({ p }, { q })
	end
	S:Match({ p }, { q })
	local late = S:Rating(p)
	S:Match({ p }, { q })
	assert(S:Rating(p) - late < first, "Beating somebody weaker is worth as much")
	assert(up.n >= 1 and p:GetAttribute("Division") == S:Division(p).name, "Nobody climbs")
	assert(S:Rating(q) >= cfg.floor, "The rating falls through the floor")
	assert(#S:Pairs({ { who = p, since = -1e6 }, { who = q, since = 0 } }) == 1, "Nobody finds an opponent")
	t.run(0.5)
	assert(t.saved(p).rating == S:Rating(p), "The rating is not kept")
	return { promoted = up.n }
end
