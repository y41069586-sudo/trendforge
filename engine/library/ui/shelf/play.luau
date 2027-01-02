return function(t: any)
	local S, p, q = t.it, t.p, t.q
	local done = {}
	S:Window("Probe", { label = "Probe", icon = "star", empty = "Find something first" }, function(who, row, act)
		table.insert(done, who.Name .. row .. act)
		return row == "good"
	end)
	t.run(0.3)
	S:Fill(p, "Probe", { { key = "good", title = "Something good", about = "It costs nothing", icon = "gem", acts = { { key = "buy", text = "Buy" }, { key = "sell", text = "Sell", about = "It is gone then" } } }, { key = "shut", title = "Not yet", acts = { { key = "buy", text = "Level 5", off = true } } } })
	S:Open(p, "Probe")
	t.run(0.5)
	local function find(name: string): any
		return t.client.gui:FindFirstChild(name, true)
	end
	assert(find("Row_good") and find("Row_shut"), "The window shows no rows")
	assert(t.ask(p, "shelf", { id = "Probe", row = "good", act = "buy" }) and #done == 1, "A button does nothing")
	assert(not t.ask(p, "shelf", { id = "Probe", row = "shut", act = "buy" }) and not t.ask(p, "shelf", { id = "Probe", row = "good", act = "steal" }) and not t.ask(q, "shelf", { id = "Probe", row = "good", act = "buy" }) and #done == 1, "Buttons that nobody has count")
	find("More").Activated.fire()
	t.run(0.2)
	assert(find("Act_sell"), "The other buttons stay hidden")
	t.fits("Dock.Window")
	return true
end
