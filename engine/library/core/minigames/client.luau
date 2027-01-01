--!strict
-- What players see of the show: cards to vote with, what the next game wants
-- from them, and who won.
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local player = Players.LocalPlayer
local S = {} :: any
local gui: ScreenGui
local card: Frame
local head: TextLabel
local line: TextLabel
local row: Frame
local list: UIListLayout
local now: any = { phase = "", choices = {}, counts = {}, game = 0, winners = {}, missing = 0 }
local mine = 0
local drawn, offered = "", ""
type Choice = { button: TextButton, count: TextLabel }
local buttons: { Choice } = {}

local function label(parent: Instance, role: string, size: number): TextLabel
	local l = Instance.new("TextLabel")
	l.BackgroundTransparency = 1
	l.Text = ""
	l.TextWrapped = true
	S.style:Text(l, role)
	l.TextSize = size
	l.Parent = parent
	return l
end
-- A phone has a strip free between the goal on top and the buttons at the side:
-- there the cards are low and have no pictures.
local function small(): boolean
	local camera = workspace.CurrentCamera
	return camera ~= nil and camera.ViewportSize.Y < 500
end
local function counts()
	for i, one in buttons do
		local n = now.counts[i] or 0
		one.count.Text = if mine == i then `Your vote   {n}` elseif n == 1 then "1 vote" else `{n} votes`
	end
end
local function vote(i: number)
	S.net:Ask("minivote", { choice = i }, function(ok)
		if ok then
			mine = i
			S.style:Act("good", buttons[i] and buttons[i].button)
			counts()
		end
	end)
end
local function choices()
	for _, one in buttons do
		one.button:Destroy()
	end
	table.clear(buttons)
	mine = 0
	local low = small()
	local wide = if low then (if #now.choices > 3 then 88 else 99) elseif #now.choices > 3 then 128 else 168
	for i, which in now.choices do
		local game_ = S.cfg.games[which]
		local b = Instance.new("TextButton")
		b.Name = "Vote" .. i
		b.LayoutOrder = i
		b.Size = UDim2.fromOffset(wide, if low then 54 else 128)
		b.Text = ""
		S.style:Button(b, false, if S.style.cfg.variety > 0 then S.style:Tile(i) else nil)
		if S.icons and game_.icon ~= "" and not low then
			local view = S.icons:Make(b, game_.icon)
			view.AnchorPoint = Vector2.new(0.5, 0)
			view.Position, view.Size = UDim2.new(0.5, 0, 0, 6), UDim2.fromOffset(54, 54)
		end
		local title = label(b, "title", if low then 13 else 18)
		title.Position, title.Size = UDim2.fromOffset(if low then 3 else 8, if low then 2 else 60), UDim2.new(1, if low then -6 else -16, 0, if low then 30 else 36)
		title.Text = S.style:Words(game_.title)
		local count = label(b, "body", if low then 12 else 15)
		count.Position, count.Size = UDim2.fromOffset(3, if low then 33 else 98), UDim2.new(1, -6, 0, if low then 14 else 20)
		b.Parent = row
		b.Activated:Connect(function()
			vote(i)
		end)
		buttons[i] = { button = b, count = count }
	end
	counts()
	if string.find(UserInputService:GetLastInputType().Name, "Gamepad") and buttons[1] then
		GuiService.SelectedObject = buttons[1].button
	end
end
local function arrange(voting: boolean)
	local low, n = small(), #now.choices
	local wide = if voting then (if low then n * (if n > 3 then 94 else 105) + 4 else math.max(360, n * (if n > 3 then 138 else 178) + 18)) else (if low then 314 else 400)
	card.Size = UDim2.fromOffset(wide, if voting then (if low then 84 else 190) else (if low then 64 else 92))
	-- Wider than the strip in the middle it begins behind the coins.
	local aside = low and wide > 320
	card.AnchorPoint = Vector2.new(if aside then 0 else 0.5, 0)
	card.Position = if aside then UDim2.fromOffset(174, 34) else UDim2.new(0.5, 0, 0, if low then 34 else 84)
	head.TextSize, line.TextSize = if low then 16 else 24, if low then 13 else 18
	head.Position, head.Size = UDim2.fromOffset(12, if low then 3 else 8), UDim2.new(1, -24, 0, if low then 20 else 32)
	line.Position, line.Size = UDim2.fromOffset(12, if low then 24 else 40), UDim2.new(1, -24, 0, if low then 34 else 44)
	list.Padding = UDim.new(0, if low then 6 else 10)
	row.Position, row.Size = UDim2.fromOffset(if low then 2 else 9, if low then 25 else 46), UDim2.new(1, if low then -4 else -18, 0, if low then 54 else 134)
end
local function draw()
	local phase = now.phase
	local key = phase .. table.concat(now.choices, ",") .. now.game
	if phase == "Voting" and key == drawn then
		counts()
		return
	end
	drawn = key
	if phase ~= "Voting" then
		offered = ""
	end
	local game_ = S.cfg.games[now.game]
	local playing = player:GetAttribute("InGame") ~= nil
	row.Visible = phase == "Voting"
	if phase == "Voting" then
		head.Text, line.Text = S.style:Words(S.cfg.voteTitle), ""
		local before = mine
		choices()
		if key == offered then
			mine = before
			counts()
		end
		offered = key
	elseif phase == "Ready" and game_ then
		head.Text, line.Text = S.style:Words(game_.title), game_.rule
	elseif phase == "Results" and game_ then
		local won = #now.winners
		local own = table.find(now.winners, player.DisplayName) ~= nil
		head.Text = S.style:Words(if own then "You won" elseif won == 0 then "Nobody won" else `{now.winners[1]} won`)
		line.Text = if won > 1 then `{won} winners: {table.concat(now.winners, ", ", 1, math.min(won, 5))}` else game_.title
		S.style:Act(if own then "good" else "open", card)
	elseif phase == "Waiting" and now.missing > 0 then
		head.Text = S.style:Words("Waiting for players")
		line.Text = if now.missing == 1 then "One more and the vote begins" else `{now.missing} more and the vote begins`
	end
	local show = phase == "Voting" or phase == "Ready" or phase == "Results" or (phase == "Waiting" and now.missing > 0)
	arrange(phase == "Voting")
	line.Visible = phase ~= "Voting"
	-- Whoever came in the middle of a round knows why nothing happens to them.
	if phase == "Playing" and not playing and game_ then
		head.Text, line.Text = S.style:Words(game_.title), "This round is on. You are in the next one"
		show = true
	end
	gui.Enabled = show
	if phase ~= "Voting" and GuiService.SelectedObject and GuiService.SelectedObject:IsDescendantOf(gui) then
		GuiService.SelectedObject = nil
	end
	if show then
		S.style:Pop(card, 0.94)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
end
function S:Start()
	gui = Instance.new("ScreenGui")
	gui.Name = "Minigames"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 8
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	card = Instance.new("Frame")
	card.Name = "Card"
	card.AnchorPoint = Vector2.new(0.5, 0)
	card.Position = UDim2.new(0.5, 0, 0, 84)
	S.style:Panel(card, "main")
	card.Parent = gui
	head = label(card, "title", 24)
	head.Name = "Head"
	line = label(card, "body", 18)
	line.Name = "Line"
	row = Instance.new("Frame")
	row.Name = "Choices"
	row.BackgroundTransparency = 1
	list = Instance.new("UIListLayout")
	list.FillDirection = Enum.FillDirection.Horizontal
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Parent = row
	row.Parent = card
	gui.Parent = player:WaitForChild("PlayerGui")
	S.net.Message:Connect(function(topic, data)
		if topic == "show" then
			now = data
			draw()
		end
	end)
	player:GetAttributeChangedSignal("InGame"):Connect(draw)
	local camera = workspace.CurrentCamera
	if camera then
		local was = small()
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(function()
			if small() ~= was then
				was = small()
				drawn = ""
				draw()
			end
		end)
	end
	ReplicatedStorage:WaitForChild("Trendforge")
	S.net:Ask("show", {}, function() end)
end
return S
