return function(t: any)
	local S, p = t.it, t.p
	t.wait("a loaded profile", 10, function()
		return t.saved(p) ~= nil
	end)
	local list = S:List(p)
	assert(#list > 0, "No tasks today")
	local one, rewards, done = list[1], t.server("economy/rewards"), t.hear(S.Done)
	assert(not t.ask(p, "taskdone", { key = one.key }), "Done without doing anything")
	local stat = nil
	for _, entry in t.cfg.pool do
		stat = if entry.key == one.key then entry.stat else stat
	end
	rewards:Count(p, stat, one.goal)
	t.run(1.5)
	assert((p:GetAttribute("TasksReady") or 0) >= 1, "Nobody is told that it is done")
	assert(t.ask(p, "taskdone", { key = one.key }), "A task that was done is not paid")
	assert(not t.ask(p, "taskdone", { key = one.key }) and done.n == 1, "It is paid twice")
	local clock = S.Now
	S.Now = function()
		return clock() + 86400
	end
	local other = S:List(p)
	assert(not other[1].got and other[1].have == 0, "The next day starts with what was done yesterday")
	S.Now = clock
	return { tasks = #list }
end
