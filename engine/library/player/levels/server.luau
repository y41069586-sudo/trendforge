--!strict
local Players = game:GetService("Players")
local S = {} :: any
local worth: { [string]: number } = {}
-- Points since the last second, so a step is no change of its own.
local waiting: { [Player]: number } = {}

local function state(p: Player): (number, number)
	local d = S.save:Get(p)
	local l = d and d.rank or nil
	return if l then l.level else 1, if l then l.points else 0
end
local function tag(p: Player, level: number, rank: string)
	local head = p.Character and p.Character:FindFirstChild("Head")
	if not head then
		return
	end
	local gui = head:FindFirstChild("LevelTag") :: BillboardGui?
	if not gui then
		local new = Instance.new("BillboardGui")
		new.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
		new.Name = "LevelTag"
		new.Size = UDim2.fromScale(7, 0.9)
		new.StudsOffset = Vector3.new(0, 3.1, 0)
		new.MaxDistance = 70
		new.LightInfluence = 0
		-- One's own would hang in front of the camera all the time.
		new.PlayerToHideFrom = p
		local text = Instance.new("TextLabel")
		text.Name = "Text"
		text.Size = UDim2.fromScale(1, 1)
		text.BackgroundTransparency = 1
		text.TextScaled = true
		text.TextColor3 = Color3.fromHex(S.style.cfg.accent):Lerp(Color3.new(1, 1, 1), 0.45)
		S.style:Sign(text)
		text.Parent = new
		new.Parent = head
		gui = new
	end
	local text = (gui :: any):FindFirstChild("Text")
	text.Text = if rank ~= "" then `{rank}, level {level}` else `Level {level}`
end
local function publish(p: Player)
	if not S.save:Get(p) then
		return
	end
	local level, points = state(p)
	local rank = S.rules.rank(level, S.cfg.ranks)
	p:SetAttribute("Level", level)
	p:SetAttribute("Rank", rank)
	p:SetAttribute("LevelPoints", math.floor(points))
	p:SetAttribute("LevelMax", S.rules.need(level, S.cfg))
	tag(p, level, rank)
end
function S:Level(p: Player): number
	return (state(p))
end
local function settle(p: Player)
	local more = waiting[p]
	if not more or more <= 0 then
		return
	end
	local before, after = 1, 1
	if S.save:Update(p, function(d)
		local l = d.rank or { level = 1, points = 0 }
		before = l.level
		local level, points = S.rules.add(l.level, l.points, more, S.cfg)
		after = level
		d.rank = { level = level, points = points }
		return true
	end) then
		waiting[p] = 0
		if after > before then
			local coins = S.rules.pay(before, after, S.cfg.coins)
			if coins > 0 then
				S.money:Grant(p, "Coins", coins, function()
					return true
				end)
			end
			S.Up:Fire(p, after, S.rules.rank(after, S.cfg.ranks), coins)
		end
		publish(p)
	end
end
function S:Give(p: Player, points: number)
	waiting[p] = (waiting[p] or 0) + math.max(0, points)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/levels"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.style = ctx.systems["ui/style"]
	S.Up = ctx.shared["core/signal"].new()
	for _, row in cfg.points do
		worth[row.stat] = row.points
	end
	ctx.systems["economy/rewards"].Counted:Connect(function(p: Player, stat: string, n: number)
		if worth[stat] then
			S:Give(p, worth[stat] * n)
		end
	end)
	S.save.Ready:Connect(publish)
	Players.PlayerRemoving:Connect(function(p)
		settle(p)
		waiting[p] = nil
	end)
end
function S:Start()
	while true do
		task.wait(1)
		for _, p in Players:GetPlayers() do
			settle(p)
			-- A new body has no name on it yet.
			local head = p.Character and p.Character:FindFirstChild("Head")
			if head and not head:FindFirstChild("LevelTag") then
				publish(p)
			end
		end
	end
end
return S
