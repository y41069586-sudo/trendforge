--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/rewards"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	S.icons = ctx.systems["ui/icon"]
	-- Badges stand below the goals, so the edge of the screen keeps one button.
	S.badges = ctx.systems["meta/badges"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function claimed(goal: any): boolean
	return table.find(string.split(tostring(player:GetAttribute("Claimed") or ""), ","), S.rules.id(goal)) ~= nil
end
local function value(goal: any): number
	return tonumber(player:GetAttribute("Stat" .. goal.stat)) or 0
end
-- Pictures for what is counted. Other goals are read from their words.
local pictures: { [string]: string } = {
	Launches = "rocket",
	Finds = "paw",
	Upgrades = "gear",
	Flights = "rocket",
	Gates = "star",
	Runs = "crown",
	Wins = "crown",
	Minutes = "clock",
	Secrets = "key",
	Places = "scroll",
}
local function ready(): number
	local n = if player:GetAttribute("GiftReady") == true then 1 else 0
	for _, goal in S.cfg.goals do
		n += if not claimed(goal) and value(goal) >= goal.count then 1 else 0
	end
	return n
end
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	dock:List(body)
	local function send(topic: string, data: any, button: TextButton, refusal: string)
		local before = button.Text
		S.net:Ask(topic, data, function(ok)
			if not button.Parent then
				return
			end
			button.Text = if ok then "Yours!" else refusal
			S.style:Act(if ok then "buy" else "deny", button)
			if ok then
				dock:Coins(button)
			else
				S.style:Shake(button)
			end
			task.delay(1, function()
				if ok then
					window:Refresh()
				elseif button.Parent then
					button.Text = before
				end
			end)
		end)
	end
	local order = 0
	local function card(name: string, about: string, icon: string, tone: Color3?): (Frame, Color3)
		order += 1
		return dock:Row(body, { order = order, title = name, about = about, icon = icon, tone = tone })
	end
	if #S.cfg.days > 0 then
		local day = tonumber(player:GetAttribute("GiftDay")) or 1
		local open = player:GetAttribute("GiftReady") == true
		local c = card(`Daily gift, day {day}`, if open then `{S.short(S.cfg.days[day])} Coins` else "Come back tomorrow", "gift")
		if open then
			local button: TextButton
			button = dock:Act(c, "Open", true, function()
				send("gift", {}, button, "Not yet")
			end)
			button:SetAttribute("Act", "none")
		end
	end
	if #S.cfg.codes > 0 then
		order += 1
		local c = dock:Slab(body, UDim2.new(1, -14, 0, 62), order)
		c.LayoutOrder = order
		local box = Instance.new("TextBox")
		box.Name = "Code"
		box.Position = UDim2.new(0, 10, 0.5, -18)
		box.Size = UDim2.new(1, -156, 0, 36)
		box.PlaceholderText = "Type a code"
		box.Text = ""
		box.ClearTextOnFocus = false
		box.TextSize = 17
		S.style:Field(box)
		box.Parent = c
		local button: TextButton
		button = dock:Act(c, "Redeem", true, function()
			if box.Text ~= "" then
				send("code", { text = string.sub(box.Text, 1, 40) }, button, "Not valid")
			end
		end)
		button:SetAttribute("Act", "none")
	end
	-- What can be claimed comes first, what is done goes last.
	local goals: { { index: number, goal: any, share: number, rank: number } } = {}
	for i, goal in S.cfg.goals do
		local share = math.min(1, value(goal) / goal.count)
		local rank = if claimed(goal) then 2 elseif share >= 1 then 0 else 1
		table.insert(goals, { index = i, goal = goal, share = share, rank = rank })
	end
	table.sort(goals, function(a: any, b: any)
		return if a.rank == b.rank then a.index < b.index else a.rank < b.rank
	end)
	for _, g in goals do
		local c, color = card(
			g.goal.label,
			`{S.short(math.min(value(g.goal), g.goal.count))} of {S.short(g.goal.count)}, pays {S.short(g.goal.coins)}`,
			if g.rank == 2 then "star" else pictures[g.goal.stat] or S.icons.rules.face(g.goal.label, "star"),
			if g.rank == 2 then S.style.colors.panel:Lerp(S.style.colors.ink, 0.08) else nil
		)
		if g.rank == 0 then
			local button: TextButton
			button = dock:Act(c, `+{S.short(g.goal.coins)}`, true, function()
				send("claim", { index = g.index }, button, "Not yet")
			end)
			button:SetAttribute("Act", "none")
		elseif g.rank == 2 then
			local done = dock:Print(c, color, "title", "Done", UDim2.new(), UDim2.new(), 17)
			dock:Side(done, 126, 30)
		else
			local track = dock:Card(c, UDim2.new(), color:Lerp(Color3.new(0, 0, 0), 0.5))
			dock:Side(track, 126, 14)
			local bar = dock:Card(track, UDim2.fromScale(math.max(0.04, g.share), 1), S.style.colors.accent)
			bar.Name = "Fill"
		end
	end
	if S.badges then
		S.badges:Fill(body, order)
	end
end
function S:Start()
	local window = S.dock:Window({ id = "Rewards", label = "Rewards", icon = "gift", order = 2, fill = fill })
	while true do
		local n = ready()
		window:Badge(if n > 0 then tostring(n) else nil)
		task.wait(1)
	end
end
return S
