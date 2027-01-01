--!strict
-- Tables where one sits down and plays in turns: lines, pairs, cards, dice, and own games.
local Players = game:GetService("Players")
local S = {} :: any
type Table = { o: any, at: CFrame, seats: { any }, part: BasePart, state: any, turn: number, till: number, phase: string, stake: number }
local tables: { [string]: Table } = {}
local sits: { [Player]: Table } = {}
local dice = Random.new()
local function roll(): number
	return dice:NextNumber()
end
--- An own game: {new, moves, act, over, view} like those in the shared part.
function S:Kind(name: string, rules: any)
	S.rules.games[name] = rules
end
--- The table somebody sits at, its phase and the seat whose turn it is.
function S:At(p: Player): (string?, string?, number?)
	local d = sits[p]
	return if d then d.o.key else nil, if d then d.phase else nil, if d then d.turn else nil
end
local function nameOf(who: any): string
	return if typeof(who) == "Instance" then (who :: Player).DisplayName else S.cfg.machine
end
local function people(d: Table): { Player }
	local out = {}
	for _, who in d.seats do
		if typeof(who) == "Instance" then
			table.insert(out, who)
		end
	end
	return out
end
local function show(d: Table)
	for seat, who in d.seats do
		if typeof(who) ~= "Instance" then
			continue
		end
		local mine = d.phase == "Playing" and d.turn == seat
		local view = if d.state then S.rules.games[d.o.kind].view(d.state, seat) else {}
		local sides = {}
		for i, other in d.seats do
			sides[i] = { name = nameOf(other), score = if view.scores then view.scores[i] elseif i == d.turn and d.state then "<" else "", color = ({ "#e2574c", "#3f8cff", "#f2b33c", "#4fb85a", "#a067e0", "#e07ab0" })[i] }
		end
		S.card:Show(who, "table", {
			place = "middle",
			title = if d.phase == "Waiting" then S.cfg.waiting elseif mine then S.cfg.yours else `{nameOf(d.seats[d.turn])} {S.cfg.plays}`,
			about = view.about,
			sides = sides,
			cells = view.cells,
			columns = view.columns,
			choices = view.choices,
			till = if d.phase == "Playing" then workspace:GetServerTimeNow() + math.max(0, d.till - os.clock()) else nil,
			close = true,
		}, function(p: Player, key: string): boolean
			return S:Play(p, key)
		end)
	end
end
local function free(d: Table)
	for _, p in people(d) do
		sits[p] = nil
		S.card:Hide(p, "table")
		p:SetAttribute("Table", nil)
	end
	d.seats, d.state, d.phase, d.turn = {}, nil, "Waiting", 1
end
local function finish(d: Table, winner: number)
	local who = d.seats[winner]
	local all = people(d)
	for seat, p in d.seats do
		if typeof(p) ~= "Instance" then
			continue
		end
		local won = seat == winner
		if d.o.stake > 0 and (won or winner == 0) then
			S.money:Grant(p, "Coins", if won then d.o.stake * #d.seats else d.o.stake, function(): boolean
				return true
			end)
		end
		if won then
			S.rewards:Count(p, "TablesWon", 1)
			if #d.o.gives > 0 and #all > 1 then
				S.prizes:Give(p, d.o.gives, false)
			end
		end
		S.card:Show(p, "tableend", { place = "top", title = if winner == 0 then S.cfg.draw elseif won then S.cfg.won else `{nameOf(who)} {S.cfg.wins}`, seconds = 3 })
	end
	if S.ranks and typeof(who) == "Instance" and #all > 1 then
		local losers = {}
		for _, p in all do
			if p ~= who then
				table.insert(losers, p)
			end
		end
		S.ranks:Match({ who }, losers)
	end
	free(d)
	S.Over:Fire(d.o.key, if typeof(who) == "Instance" then who else nil, all)
end
local function move(d: Table, key: string): boolean
	local rules = S.rules.games[d.o.kind]
	if not table.find(rules.moves(d.state, d.turn), key) then
		return false
	end
	local seat = d.turn
	local again = rules.act(d.state, seat, key, roll)
	S.Moved:Fire(d.o.key, seat, key)
	local winner = rules.over(d.state)
	if winner then
		show(d)
		finish(d, winner)
		return true
	end
	d.turn = S.rules.next(d.state, seat, #d.seats, again)
	-- A machine takes a moment, so one can follow what it does.
	d.till = os.clock() + (if typeof(d.seats[d.turn]) == "Instance" then d.o.seconds else S.cfg.thinks)
	show(d)
	return true
end
--- A move of a player at the table. False when it is not their turn or not allowed.
function S:Play(p: Player, key: string): boolean
	local d = sits[p]
	return d ~= nil and d.phase == "Playing" and d.seats[d.turn] == p and move(d, key)
end
local function begin(d: Table)
	local paid: { Player } = {}
	for _, p in people(d) do
		if d.o.stake > 0 then
			if S.money:Buy(p, "Coins", d.o.stake, function(): boolean
				return true
			end) then
				table.insert(paid, p)
			else
				S.kit:Say(p, S.cfg.poor)
				for _, other in paid do
					S.money:Grant(other, "Coins", d.o.stake, function(): boolean
						return true
					end)
				end
				S:Stand(p)
				return
			end
		end
	end
	d.phase, d.turn = "Playing", dice:NextInteger(1, #d.seats)
	d.state = S.rules.games[d.o.kind].new(d.o, #d.seats, roll)
	d.till = os.clock() + (if typeof(d.seats[d.turn]) == "Instance" then d.o.seconds else S.cfg.thinks)
	show(d)
	S.Began:Fire(d.o.key, people(d))
end
--- Sits somebody down at a table. It begins when enough sit there.
function S:Sit(p: Player, key: string): boolean
	local d = tables[key]
	if not d or sits[p] or d.phase ~= "Waiting" or #d.seats >= d.o.seats or not S.kit:Body(p) then
		return false
	end
	if d.o.stake > 0 and (S.money:Balance(p, "Coins") or 0) < d.o.stake then
		S.kit:Say(p, S.cfg.poor)
		return false
	end
	table.insert(d.seats, p)
	sits[p] = d
	p:SetAttribute("Table", key)
	local turn = CFrame.Angles(0, (#d.seats - 1) * math.pi * 2 / d.o.seats, 0)
	local at = (d.at * turn * CFrame.new(0, 3, d.o.distance)).Position
	S.kit:Put(p, CFrame.lookAt(at, Vector3.new(d.at.X, at.Y, d.at.Z)))
	d.till = os.clock() + (if #d.seats >= d.o.seats then 1 else S.cfg.wait)
	show(d)
	return true
end
--- Gets up. In the middle of a game that is a defeat, the others go on or win.
function S:Stand(p: Player)
	local d = sits[p]
	if not d then
		return
	end
	local seat = table.find(d.seats, p) :: number
	sits[p] = nil
	p:SetAttribute("Table", nil)
	S.card:Hide(p, "table")
	if d.phase == "Playing" then
		d.seats[seat] = "machine"
		local left = people(d)
		if #left == 1 then
			finish(d, table.find(d.seats, left[1]) :: number)
			return
		elseif #left == 0 then
			free(d)
			return
		end
	else
		table.remove(d.seats, seat)
	end
	show(d)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/tables"]
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.zones = ctx.systems["world/triggers"]
	S.labels = ctx.systems["ui/labels"]
	S.ranks = ctx.systems["meta/ranks"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Moved, S.Over = signal.new(), signal.new(), signal.new()
	Players.PlayerRemoving:Connect(function(p)
		S:Stand(p)
	end)
end
function S:Start()
	for _, o in S.cfg.tables do
		local at = S.kit:Spot(o.spot)
		local top: BasePart
		if o.model ~= "" then
			top = S.kit:Make(o.model, at, o.scale, true).PrimaryPart
		else
			local tone = Color3.fromHex(o.color)
			top = S.kit:Part("Table_" .. o.key, Vector3.new(0.5, 5, 5), at * CFrame.new(0, 2.6, 0) * CFrame.Angles(0, 0, math.rad(90)), tone);
			(top :: Part).Shape = Enum.PartType.Cylinder
			top.CanCollide = true
			local leg = S.kit:Part("Leg", Vector3.new(1, 2.4, 1), at * CFrame.new(0, 1.2, 0), tone:Lerp(Color3.new(), 0.35))
			leg.CanCollide = true
			for i = 1, o.seats do
				local stool = S.kit:Part("Stool", Vector3.new(1.6, 0.4, 1.6), at * CFrame.Angles(0, (i - 1) * math.pi * 2 / o.seats, 0) * CFrame.new(0, 1.3, o.distance + 0.4), tone:Lerp(Color3.new(), 0.2))
				S.kit:Part("Post", Vector3.new(0.4, 1.2, 0.4), stool.CFrame * CFrame.new(0, -0.7, 0), tone:Lerp(Color3.new(), 0.5))
			end
		end
		local d: Table = { o = o, at = at, seats = {}, part = top, state = nil, turn = 1, till = 0, phase = "Waiting", stake = o.stake }
		tables[o.key] = d
		S.labels:Set(top, { title = o.name, about = if o.stake > 0 then `{o.stake} Coins` else nil, height = 4 })
		S.zones:Prompt(top, S.cfg.sit, function(p: Player)
			if not S:Sit(p, o.key) and not sits[p] then
				S.kit:Say(p, S.cfg.full)
			end
		end, 12, 0)
	end
	S.kit:Every(0.25, function()
		for _, d in tables do
			for _, p in people(d) do
				local root = S.kit:Body(p)
				-- The cross of the card only hides it: whoever closes it has got up.
				if not root or (root.Position - d.at.Position).Magnitude > d.o.distance + 14 or not S.card:Get(p, "table") then
					S:Stand(p)
				end
			end
			if d.phase == "Waiting" and #d.seats > 0 and os.clock() >= d.till then
				if #d.seats < d.o.least and d.o.machine then
					while #d.seats < d.o.least do
						table.insert(d.seats, "machine")
					end
				end
				if #d.seats >= d.o.least then
					begin(d)
				end
			elseif d.phase == "Playing" and os.clock() >= d.till then
				move(d, S.rules.think(d.o.kind, d.state, d.turn, #d.seats, roll))
			end
		end
	end)
end
return S
