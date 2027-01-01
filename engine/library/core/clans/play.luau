return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	local card, save = t.server("ui/card"), t.server("core/save")
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	t.run(0.5)
	local founded, joined, gone, level = t.hear(S.Founded), t.hear(S.Joined), t.hear(S.Gone), t.hear(S.Level)
	local color = cfg.colors[1]
	assert(not S:Found(p, "Something", "Rude", color), "Any name is taken")
	if cfg.price > 0 then
		local have = t.coins(p)
		if have < cfg.price then
			assert(not S:Found(p, cfg.first[1], cfg.second[1], color), "It costs nothing")
		end
		t.rich(p, cfg.price)
	end
	-- Founded by hand: the window, then a name on the card.
	local coins = t.coins(p)
	assert(t.ask(p, "shelf", { id = "Clans", row = "found", act = "found" }), "No button to found one")
	t.run(0.2)
	t.client.settle()
	t.fits("Card_clannames")
	assert(t.ask(p, "card", { id = "clannames", key = card:Get(p, "clannames").cells[1].key }), "The name on the card does nothing")
	local of = S:Of(p)
	assert(founded.n == 1 and of.lead and of.count == 1 and t.coins(p) == coins - cfg.price, "It is not founded, or costs something else")
	assert(p:GetAttribute("Titles"):find(of.name, 1, true) and p:GetAttribute("Clan") == of.id, "Nobody sees it")
	local function record(): any
		return save:Look("clan" .. of.id)
	end
	for key in record() do
		assert(key ~= "members", "The record lists who plays")
	end
	-- Wrong code, closed door, right code.
	assert(not S:Join(q, "AAAAAA") and not S:Join(q, "x"), "Any code works")
	assert(t.ask(p, "shelf", { id = "Clans", row = "door", act = "shut" }) and not S:Join(q, of.id), "A closed club lets people in")
	assert(t.ask(p, "shelf", { id = "Clans", row = "door", act = "open" }), "It cannot be opened again")
	assert(t.ask(p, "shelf", { id = "Clans", row = "code", act = "invite" }) and card:Get(q, "claninvite"), "Nobody is invited")
	assert(t.ask(q, "card", { id = "claninvite", key = "yes" }) and joined.n == 1 and S:Same(p, q), "The invitation does not work")
	assert(record().count == 2 and not S:Of(q).lead, "Wrong number of members")
	-- Points make it better for both, and are written down.
	local before = record().points
	S:Give(q, cfg.level)
	assert(level.n == 1 and S:Of(p).level == 2, `Points bring no level: {level.n}, {S:Of(p).level} with {S:Of(p).points}`)
	if cfg.bonus ~= "none" then
		assert(t.server("core/effects"):Factor(p, cfg.bonus) >= 1 + cfg.each - 1e-6, "The level is worth nothing")
	end
	for _, one in cfg.counts do
		local have = S:Of(p).points
		t.server("economy/rewards"):Count(p, one.stat, 3)
		assert(S:Of(p).points == have + math.floor(3 * one.each), "What one does counts nothing")
	end
	t.run(cfg.save + 11)
	assert(record().points >= before + cfg.level, `The points are not written down: {record().points} of {S:Of(p).points}`)
	assert((save:Top("clans", 5) or {})[1], "No list of the best")
	-- Only the leader sends away, and leading can be handed on.
	assert(not S:Lead(q, "kick", p), "Anybody sends the leader away")
	assert(S:Lead(p, "crown", q) and S:Of(q).lead and not S:Of(p).lead, "It cannot be handed on")
	assert(S:Lead(q, "kick", p) and not S:Of(p) and record().count == 1 and p:GetAttribute("Clan") == nil, "Somebody sent away stays")
	assert(S:Join(p, of.id), "One cannot come back")
	-- It is there after coming back, and the next one leads when the leader goes for good.
	local id = p.UserId
	t.leave(p)
	local again = t.join(id)
	t.wait("the club", 20, function()
		return S:Of(again)
	end)
	assert(S:Of(again).id == of.id and record().count == 2, "It is gone after coming back")
	assert(S:Leave(q) and gone.n == 2 and not S:Of(q), "Nobody gets out")
	t.leave(again)
	again = t.join(id)
	t.wait("somebody leads", 20, function()
		return S:Of(again) and S:Of(again).lead
	end)
	assert(S:Leave(again) and record().name == nil, "An empty club stays for ever")
	return { level = level.n }
end
