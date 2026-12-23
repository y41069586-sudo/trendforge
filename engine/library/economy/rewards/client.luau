--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/rewards"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.net = ctx.systems["core/net"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
end
local function claimed(goal: any): boolean
	return table.find(string.split(tostring(player:GetAttribute("Claimed") or ""), ","), S.rules.id(goal)) ~= nil
end
local function value(goal: any): number
	return tonumber(player:GetAttribute("Stat" .. goal.stat)) or 0
end
local function ready(): number
	local n = if player:GetAttribute("GiftReady") == true then 1 else 0
	for _, goal in S.cfg.goals do
		n += if not claimed(goal) and value(goal) >= goal.count then 1 else 0
	end
	return n
end
local function side(node: GuiObject)
	node.AnchorPoint = Vector2.new(1, 0.5)
	node.Position = UDim2.new(1, -10, 0.5, 0)
	node.Size = UDim2.fromOffset(124, 36)
end
local function fill(body: ScrollingFrame, window: any)
	local dock = S.dock
	local list = Instance.new("UIListLayout")
	list.Padding = UDim.new(0, 8)
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = body
	local function send(topic: string, data: any, button: TextButton, refusal: string)
		local before = button.Text
		S.net:Ask(topic, data, function(ok)
			if not button.Parent then
				return
			end
			button.Text = if ok then "Yours!" else refusal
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
	local function card(name: string, about: string): Frame
		order += 1
		local c = dock:Card(body, UDim2.new(1, -8, 0, 58))
		c.LayoutOrder = order
		local title = dock:Label(c, "title", name, UDim2.new(1, -156, 0, 26), UDim2.fromOffset(14, 5), 17)
		title.TextXAlignment = Enum.TextXAlignment.Left
		local text = dock:Label(c, "soft", about, UDim2.new(1, -156, 0, 18), UDim2.fromOffset(14, 32), 14)
		text.TextXAlignment = Enum.TextXAlignment.Left
		return c
	end
	if #S.cfg.days > 0 then
		local day = tonumber(player:GetAttribute("GiftDay")) or 1
		local open = player:GetAttribute("GiftReady") == true
		local c = card(`Daily gift, day {day}`, if open then `{S.short(S.cfg.days[day])} Coins` else "Come back tomorrow")
		if open then
			local button: TextButton
			button = dock:Action(c, "Open", true, function()
				send("gift", {}, button, "Not yet")
			end)
			side(button)
		end
	end
	if #S.cfg.codes > 0 then
		order += 1
		local c = dock:Card(body, UDim2.new(1, -8, 0, 58))
		c.LayoutOrder = order
		local box = Instance.new("TextBox")
		box.Name = "Code"
		box.Position = UDim2.new(0, 10, 0.5, -18)
		box.Size = UDim2.new(1, -156, 0, 36)
		box.PlaceholderText = "Type a code"
		box.Text = ""
		box.ClearTextOnFocus = false
		box.TextSize = 17
		S.style:Button(box, false)
		box.PlaceholderColor3 = S.style.colors.soft
		box.Parent = c
		local button: TextButton
		button = dock:Action(c, "Redeem", true, function()
			if box.Text ~= "" then
				send("code", { text = string.sub(box.Text, 1, 40) }, button, "Not valid")
			end
		end)
		side(button)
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
		local c = card(g.goal.label, `{S.short(math.min(value(g.goal), g.goal.count))} of {S.short(g.goal.count)}, pays {S.short(g.goal.coins)}`)
		if g.rank == 0 then
			local button: TextButton
			button = dock:Action(c, `+{S.short(g.goal.coins)}`, true, function()
				send("claim", { index = g.index }, button, "Not yet")
			end)
			side(button)
		elseif g.rank == 2 then
			side(dock:Label(c, "soft", "Done", UDim2.new(), UDim2.new(), 16))
		else
			local track = dock:Card(c, UDim2.new(), S.style.colors.panel)
			side(track)
			track.Size = UDim2.fromOffset(124, 12)
			local bar = dock:Card(track, UDim2.fromScale(math.max(0.04, g.share), 1), S.style.colors.accent)
			bar.Name = "Fill"
		end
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
