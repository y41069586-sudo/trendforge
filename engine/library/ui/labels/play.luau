return function(t: any)
	local box = t.server("core/kit"):Make("Table", t.spawn, 1, true)
	t.it:Set(box, { title = "Golden crate", about = "3 left", tone = "#ffcc00" })
	t.it:Title(t.p, "rank", "Champion", "#ff0000", 1)
	t.it:Title(t.p, "streak", "5 in a row", nil, 2)
	t.run(0.3)
	local gui = t.client.gui
	-- Other blocks write over their things too, ours is the one with these words.
	local function mine(): any
		for _, one in gui:GetChildren() do
			if one.Name == "Label" and one.Line1.Text == "Golden crate" then
				return one
			end
		end
		return nil
	end
	local label, titles = mine(), nil :: any
	for _, one in gui:GetChildren() do
		titles = if one.Name == "Titles" and one:FindFirstChild("Line1", true) and one.Line1.Text == "Champion" then one else titles
	end
	assert(label and label.Line1.Text == "Golden crate" and label.Line2.Text == "3 left", "The words are not shown")
	assert(titles and titles.Line1.Text == "Champion" and titles.Line2.Text == "5 in a row", "The title is not shown")
	t.it:Set(box, { title = "Golden crate", about = "2 left" })
	t.run(0.2)
	assert(mine().Line2.Text == "2 left", "An old number stays")
	t.it:Title(t.p, "rank", nil)
	t.it:Title(t.p, "streak", nil)
	box:Destroy()
	t.run(0.2)
	local left = false
	for _, one in gui:GetDescendants() do
		left = left or (one:IsA("TextLabel") and (one.Text == "Champion" or one.Text == "5 in a row"))
	end
	assert(not mine() and not left, "Words without a thing")
end
