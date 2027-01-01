return function(t: any)
	local S, p, q = t.it, t.p, t.q
	local function card(id: string): any
		return t.client.gui:FindFirstChild("Panels"):FindFirstChild("Card_" .. id)
	end
	local said = {}
	S:Show("all", "probe", { place = "middle", title = "Which way", about = "All decide together", sides = { { name = "Red", score = 1 }, { name = "Blue", score = 0 } }, rows = { { text = "Mira", value = 12 } }, choices = { { key = "left", text = "Left" }, { key = "right", text = "Right", off = true } }, seconds = 20 }, function(who, key)
		table.insert(said, who.Name .. key)
		return key == "left"
	end)
	t.run(0.3)
	local one = card("probe")
	assert(one and one:FindFirstChild("Choice2") and one:FindFirstChild("Side2") and one:FindFirstChild("Row1"), "Parts of the card are missing")
	assert(t.ask(p, "card", { id = "probe", key = "left" }) and #said == 1, "The answer does not arrive")
	assert(not t.ask(p, "card", { id = "probe", key = "right" }) and not t.ask(q, "card", { id = "probe", key = "up" }) and not t.ask(p, "card", { id = "nothing", key = "left" }) and #said == 1, "Answers that are not on the card count")
	S:Show("all", "probe", { place = "middle", title = "Which way", about = "All decide together", sides = { { name = "Red", score = 2 }, { name = "Blue", score = 0 } }, rows = { { text = "Mira", value = 12 } }, choices = { { key = "left", text = "Left" }, { key = "right", text = "Right" } }, seconds = 2 })
	t.run(0.3)
	assert(card("probe") == one, "The card is built again for a score")
	t.run(2.2)
	assert(not card("probe") and not S:Get(p, "probe"), "It stays for ever")
	S:Show(p, "word", { title = "Say it", field = "Your answer", close = true })
	t.run(0.2)
	assert(card("word"):FindFirstChild("Field") and t.ask(p, "card", { id = "word", key = "hello there" }) and t.ask(p, "card", { id = "word", key = "close" }) and not card("word"), "Typing or closing does not work")
	-- What one opened oneself stays in front of what comes for everybody.
	local long = {}
	for i = 1, 8 do
		long[i] = { text = i .. ". Somebody", value = i }
	end
	S:Show(p, "mine", { place = "middle", title = "My own", rows = long, close = true })
	S:Show("all", "common", { place = "middle", title = "For all", rows = long })
	t.run(0.3)
	t.client.settle()
	assert(card("mine").Visible, "A card for everybody hides the own one")
	S:Hide(p, "mine")
	t.run(0.3)
	assert(card("common").Visible, "The one for everybody does not come afterwards")
	S:Hide("all", "common")
	-- Big boards, many choices and long words on a phone.
	local cells, hand, rows = {}, {}, {}
	for i = 1, 42 do
		cells[i] = { key = "c" .. i, text = "O" }
	end
	for i = 1, 16 do
		hand[i] = { key = "h" .. i, text = tostring(i) }
	end
	for i = 1, 8 do
		rows[i] = { text = i .. ". Somebody With A Long Name", value = 12345 }
	end
	for name, spec in {
		board = { title = "Your turn", sides = { { name = "Mira", score = 2 }, { name = "Robot", score = 1 } }, cells = cells, columns = 7, close = true, seconds = 60 },
		hand = { title = "Your turn", cells = { { key = "top", text = "7", off = true } }, columns = 1, choices = hand, sides = { { name = "Mira", score = 2 }, { name = "Robot", score = 1 }, { name = "Lee", score = 5 }, { name = "Kim", score = 5 } }, close = true },
		words = { title = "A question that is rather long for a small card", about = "And a hint below it that runs over more than one line on a phone, as hints tend to do.", choices = { { key = "a", text = "The first long answer" }, { key = "b", text = "Another answer" }, { key = "c", text = "No" }, { key = "d", text = "All of them together" } }, seconds = 60 },
		table = { title = "Results", rows = rows, close = true },
	} :: any do
		spec.place = "middle"
		S:Show(p, name, spec)
		t.run(0.4)
		t.fits("Card_" .. name)
		S:Hide(p, name)
		t.run(0.1)
	end
	-- Two long ones at once: the newer one is whole on a phone, the other one comes back.
	S:Show(p, "first", { place = "middle", title = "Results", rows = rows })
	S:Show(p, "second", { place = "middle", title = "Results", rows = rows })
	t.run(0.4)
	t.fits("Card_second")
	S:Hide(p, "second")
	t.run(0.2)
	assert(card("first").Visible, "A card that made room stays away")
	t.fits("Card_first")
	S:Hide(p, "first")
	return true
end
