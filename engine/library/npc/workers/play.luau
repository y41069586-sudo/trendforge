return function(t: any)
	local S, p, q, cfg = t.it, t.p, t.q, t.cfg
	t.wait("a profile", 10, function()
		return t.saved(p) and t.saved(q)
	end)
	t.run(1)
	local hired, rounds, away = t.hear(S.Hired), t.hear(S.Round), t.hear(S.Away)
	local kind = cfg.kinds[1]
	for _, k in cfg.kinds do
		local free = true
		for _, step in k.steps do
			free = free and step.job == ""
		end
		kind = if free then k else kind
	end
	t.rich(p, kind.price * 30 + cfg.train * 4 + 100)
	local coins = t.coins(p)
	local id
	assert(t.ask(p, "shelf", { id = "Workers", row = "+" .. kind.key, act = "hire" }) and hired.n == 1, "Nobody is hired")
	id = hired.last[3]
	assert(t.coins(p) == coins - kind.price, "It costs something else")
	local one = assert(S:Bodies(p)[id], "Nobody comes")
	-- It walks its round and pays at its end.
	local from = one.w.at
	local paid = t.server("economy/prizes").Given
	local got = t.hear(paid)
	local moved, carried = 0, false
	t.wait("a whole round", 120, function()
		moved = math.max(moved, (one.w.at - from).Magnitude)
		carried = carried or one.load ~= nil
		return rounds.n >= 2
	end)
	assert(moved > 3 and got.n >= 2, "It earns something without walking")
	for _, step in kind.steps do
		assert(step.carries == "" or carried, "It carries nothing")
	end
	-- Better with training, and only its owner has a say.
	assert(not t.ask(q, "shelf", { id = "Workers", row = id, act = "fire" }) and S:Bodies(p)[id], "Somebody else lets my helper go")
	local speed = one.w.speed
	assert(S:Train(p, id) and S:List(p)[id].level == 2 and one.w.speed >= speed, "Training does nothing")
	for _ = 1, kind.most do
		S:Hire(p, kind.key)
	end
	local n = 0
	for _ in S:Bodies(p) do
		n += 1
	end
	assert(n == kind.most, `{n} helpers, {kind.most} are allowed`)
	assert(S:Fire(p, id) and not S:Bodies(p)[id], "It does not go")
	-- Own work, and waiting while there is none.
	local calls, ready = 0, false
	S:Job("probe", function()
		calls += 1
		return ready
	end)
	local _, other = next(S:Bodies(p))
	local steps = other.kind.steps
	other.kind = table.clone(other.kind)
	other.kind.steps = { { spot = steps[1].spot, seconds = 0, job = "probe", carries = "" } }
	other.step, other.state, other.till = 1, "works", 0
	local before = rounds.n
	t.run(2.5)
	assert(calls >= 2 and other.step == 1 and other.state == "works", "It does not wait for work")
	ready = true
	t.wait("the job", 5, function()
		return rounds.n > before
	end)
	-- They work on while their owner is away.
	local user = p.UserId
	if cfg.away > 0 and kind.gives[1].kind == "coins" then
		t.server("core/save"):Update(p, function(d: any)
			d.workers.seen -= 3600
			return true
		end)
		t.leave(p)
		local again = t.join(user)
		t.wait("the helpers again", 15, function()
			return next(S:Bodies(again))
		end)
		assert(away.n == 1 and away.last[2] > 0 and t.coins(again) > 0, "Nothing was earned meanwhile")
	end
	return { rounds = rounds.n }
end
