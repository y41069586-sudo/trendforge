return function(t: any)
	local box = t.server("core/kit"):Make("Table", t.spawn, 1, true)
	t.it:Set(box, { title = "Golden crate", about = "3 left", tone = "#ffcc00" })
	t.it:Title(t.p, "probe one", "Champion of this probe", "#ff0000", 1)
	t.it:Title(t.p, "probe two", "5 probes in a row", nil, 2)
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
	local label = mine()
	-- Ranks and streaks of other blocks may stand over the same head.
	local first, second = 0, 0
	for _, one in gui:GetChildren() do
		for i = 1, if one.Name == "Titles" then 12 else 0 do
			local line = one:FindFirstChild("Line" .. i)
			first = if line and line.Text == "Champion of this probe" then i else first
			second = if line and line.Text == "5 probes in a row" then i else second
		end
	end
	assert(label and label.Line1.Text == "Golden crate" and label.Line2.Text == "3 left", "The words are not shown")
	assert(first > 0 and second > first, "The titles are not shown one under the other")
	t.it:Set(box, { title = "Golden crate", about = "2 left" })
	t.run(0.2)
	assert(mine().Line2.Text == "2 left", "An old number stays")
	t.it:Title(t.p, "probe one", nil)
	t.it:Title(t.p, "probe two", nil)
	box:Destroy()
	t.run(0.2)
	local left = false
	for _, one in gui:GetDescendants() do
		left = left or (one:IsA("TextLabel") and (one.Text == "Champion of this probe" or one.Text == "5 probes in a row"))
	end
	assert(not mine() and not left, "Words without a thing")
end
