return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("plots", 12, function()
		return S:Plot(p) and S:Plot(q) and t.saved(p)
	end)
	assert(S:Plot(p) ~= S:Plot(q), "Two share a plot")
	local planted, harvested, ripened = t.hear(S.Planted), t.hear(S.Harvested), t.hear(S.Ripened)
	local kind = cfg.kinds[1]
	local place = S:Plot(p).places[1]
	local function press(who: any)
		t.world.move(who, place.pad.Position + t.roblox.Vector3.new(0, 3, 2))
		t.world.use(who, place.pad)
		t.run(0.2)
	end
	t.rich(p, kind.price * 20 + 10)
	press(q)
	assert(planted.n == 0 and not t.server("ui/card"):Get(q, "grow"), "Somebody else plants on my plot")
	press(p)
	local card = t.server("ui/card"):Get(p, "grow")
	assert(card and #card.choices == #cfg.kinds, "Nothing to choose from")
	t.fits("Card_grow")
	local coins = t.coins(p)
	assert(t.ask(p, "card", { id = "grow", key = kind.key }) and planted.n == 1, "Nothing is planted")
	assert(t.coins(p) == coins - kind.price, "It costs something else")
	assert(place.model and not S:Plant(p, 1, kind.key), "Two on one place")
	assert(not S:Harvest(p, 1), "It is harvested before it is ripe")
	-- Water halves the wait, or however slow it is without.
	local dry = S:Left(p, 1)
	if cfg.wet > 0 and cfg.dry < 1 then
		press(p)
		assert(S:Left(p, 1) < dry, `Water does nothing: {dry} and {S:Left(p, 1)}`)
		assert(not S:Water(p, 1), "More water than it can take")
	end
	local first = place.model
	t.run(S:Left(p, 1) + 2)
	assert(S:Left(p, 1) == 0 and ripened.n >= 1 and place.model ~= first, "It does not get ripe")
	assert(not S:Harvest(q, 1), "Somebody else harvests")
	coins = t.coins(p)
	press(p)
	assert(harvested.n == 1, "It is not harvested")
	if kind.gives[1].kind == "coins" then
		assert(t.coins(p) >= coins + kind.gives[1].amount, "The harvest pays nothing")
	end
	-- One that bears again stays.
	for _, k in cfg.kinds do
		if k.again > 0 then
			S:Seeds(p, k.key, 1)
			coins = t.coins(p)
			assert(S:Plant(p, 2, k.key) and t.coins(p) == coins, "A seed one has costs something")
			S:Faster(p, "probe", 1000)
			t.run(2)
			assert(S:Harvest(p, 2) == k.key and S:Left(p, 2) ~= nil, "It does not bear again")
			S:Faster(p, "probe", nil)
			assert(S:Left(p, 2) > 0, "It bears without an end")
			break
		end
	end
	-- It goes on while the player is away.
	assert(S:Plant(p, 1, kind.key), "The place is not free again")
	local left, id = S:Left(p, 1), p.UserId
	t.leave(p)
	assert(not place.model, "It stands there without its owner")
	t.run(4)
	local again = t.join(id)
	t.wait("the plot again", 15, function()
		return S:Plot(again) and S:Left(again, 1)
	end)
	assert(S:Left(again, 1) <= math.max(0, left - 4), "It waits while nobody is there")
	return { harvested = harvested.n }
end
