--!strict
-- A theme, time to make something, then one after the other on the stage and stars for each.
local Players = game:GetService("Players")
local S = {} :: any
local phase = "Waiting"
local till = 0
local theme = ""
local queue: { Player } = {}
local now: Player? = nil
local votes: { [Player]: { [Player]: number } } = {}
local given: { [Player]: { number } } = {}
local used: { string } = {}
local home: { [Player]: CFrame } = {}
local dice = Random.new()
--- "Waiting", "Making", "Showing" or "Over", the seconds left and the theme.
function S:Phase(): (string, number, string)
	return phase, math.max(0, till - os.clock()), theme
end
local function pick(): string
	local free = {}
	for _, one in S.cfg.themes do
		if not table.find(used, one) then
			table.insert(free, one)
		end
	end
	if #free == 0 then
		table.clear(used)
		free = S.cfg.themes
	end
	local one = free[dice:NextInteger(1, #free)]
	table.insert(used, one)
	return one
end
--- Starts a round, with a theme of one's own if wanted.
function S:Begin(about: string?): boolean
	local all = Players:GetPlayers()
	if phase == "Making" or phase == "Showing" or #all < S.cfg.minimum then
		return false
	end
	phase, till, theme = "Making", os.clock() + S.cfg.make, about or pick()
	table.clear(votes)
	table.clear(given)
	table.clear(home)
	queue = {}
	S.card:Show("all", "theme", { place = "top", title = theme, about = S.cfg.task, seconds = S.cfg.make })
	S.Chosen:Fire(theme)
	return true
end
local function over()
	phase, till, now = "Over", os.clock() + S.cfg.pause, nil
	local list = {}
	for p, got in votes do
		if p.Parent then
			local fair = {}
			for by, stars in got do
				if S.rules.fair(given[by] or {}) then
					table.insert(fair, stars)
				end
			end
			table.insert(list, { who = p, name = p.DisplayName, value = S.rules.score(fair, S.cfg.stars) })
		end
	end
	local all = S.results:Show(list, { title = theme })
	for _, one in all do
		S.rewards:Count(one.who, if one.place == 1 then "ShowsWon" else "Shows", 1)
	end
	S.Over:Fire(all, theme)
end
local function back(p: Player)
	local root = S.kit:Body(p)
	if root and home[p] then
		S.kit:Put(p, home[p])
	end
end
local function nextOne()
	if now then
		back(now)
		S.Done:Fire(now)
	end
	local found: Player? = nil
	while #queue > 0 and not found do
		local one = table.remove(queue, 1) :: Player
		found = if one.Parent and S.kit:Body(one) then one else nil
	end
	now = found
	if not found then
		S.card:Hide("all", "stars")
		over()
		return
	end
	local p: Player = found
	till = os.clock() + S.cfg.show
	votes[p] = {}
	if S.cfg.stage ~= "" then
		home[p] = (p.Character :: Model):GetPivot()
		S.kit:Put(p, S.kit:Spot(S.cfg.stage) * CFrame.new(0, 3.5, 0))
	end
	S.motion:Play(p, "cheer")
	local choices = {}
	for i = 1, S.cfg.stars do
		table.insert(choices, { key = tostring(i), text = tostring(i), icon = "star", color = S.cfg.color })
	end
	S.card:Hide("all", "stars")
	for _, judge in Players:GetPlayers() do
		if judge == p then
			S.card:Show(judge, "stars", { place = "bottom", title = S.cfg.yours, seconds = S.cfg.show })
		else
			S.card:Show(judge, "stars", { place = "bottom", title = p.DisplayName, choices = choices, seconds = S.cfg.show }, function(by: Player, key: string): boolean
				local stars = tonumber(key)
				if now ~= p or not stars or votes[p][by] then
					return false
				end
				votes[p][by] = stars
				given[by] = given[by] or {}
				table.insert(given[by], stars)
				S.card:Show(by, "stars", { place = "bottom", title = `{p.DisplayName}  {stars}/{S.cfg.stars}`, seconds = math.max(0.5, till - os.clock()) })
				S.Rated:Fire(by, p, stars)
				return true
			end)
		end
	end
	S.Shown:Fire(p, theme)
end
--- Ends the time to make something now.
function S:Present()
	if phase ~= "Making" then
		return
	end
	phase = "Showing"
	S.card:Hide("all", "theme")
	queue = {}
	for _, p in Players:GetPlayers() do
		if S.Allowed(p) then
			table.insert(queue, p)
		end
	end
	queue = S.shuffle(queue, function(): number
		return dice:NextNumber()
	end)
	nextOne()
end
--- Replace it: who takes part, like only whoever built something.
function S.Allowed(_p: Player): boolean
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/judging"]
	S.shuffle = ctx.shared["core/kit"].shuffle
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.results = ctx.systems["ui/results"]
	S.rewards = ctx.systems["economy/rewards"]
	S.motion = ctx.systems["player/motion"]
	local signal = ctx.shared["core/signal"]
	S.Chosen, S.Shown, S.Done, S.Rated, S.Over = signal.new(), signal.new(), signal.new(), signal.new(), signal.new()
	Players.PlayerRemoving:Connect(function(p)
		votes[p], given[p], home[p] = nil, nil, nil
		if now == p then
			now, till = nil, 0
		end
	end)
end
function S:Start()
	S.kit:Every(0.25, function()
		if phase == "Making" and os.clock() >= till then
			S:Present()
		elseif phase == "Showing" and os.clock() >= till then
			nextOne()
		elseif S.cfg.auto and (phase == "Waiting" or phase == "Over") and os.clock() >= till then
			if not S:Begin() then
				phase, till = "Waiting", os.clock() + 2
				S.card:Show("all", "theme", { place = "top", title = `{S.cfg.missing} {S.cfg.minimum - #Players:GetPlayers()}`, seconds = 2.5 })
			end
		end
	end)
end
return S
