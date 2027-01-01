--!strict
-- Two sides in an arena of their own, best of several, with a stake if wanted.
local Players = game:GetService("Players")
local S = {} :: any
type Duel = { pad: any, sides: { { Player } }, out: { [Player]: boolean }, points: { number }, phase: string, till: number, from: { [Player]: CFrame }, stake: number, id: number }
local duels: { [string]: Duel } = {}
local of: { [Player]: Duel } = {}
local side: { [Player]: number } = {}
local asks: { [Player]: { to: Player, till: number } } = {}
local pads: { [string]: any } = {}
local stand: { [string]: number } = {}
local last = 0
--- The duel somebody is in: the key of its place and the side, or nil.
function S:In(p: Player): (string?, number?)
	local d = of[p]
	return if d then d.pad.key else nil, side[p]
end
local function all(d: Duel): { Player }
	local list = {}
	for _, team in d.sides do
		for _, p in team do
			table.insert(list, p)
		end
	end
	return list
end
local function names(team: { Player }): string
	local out = {}
	for _, p in team do
		table.insert(out, p.DisplayName)
	end
	return table.concat(out, " + ")
end
local function board(d: Duel)
	S.card:Show(all(d), "duel", {
		place = "top",
		till = workspace:GetServerTimeNow() + math.max(0, d.till - os.clock()),
		title = if d.pad.best > 1 then `{S.cfg.bestOf} {d.pad.best}` else d.pad.name,
		sides = { { name = names(d.sides[1]), score = d.points[1], color = "#e2574c" }, { name = names(d.sides[2]), score = d.points[2], color = "#3f8cff" } },
	})
end
local function place(d: Duel)
	d.out = {}
	for s, team in d.sides do
		local at = S.kit:Spot(if s == 1 then d.pad.arenaA else d.pad.arenaB)
		local other = S.kit:Spot(if s == 1 then d.pad.arenaB else d.pad.arenaA).Position
		for i, p in team do
			local root, human = S.kit:Body(p)
			if root and human then
				local here = (at * CFrame.new((i - (#team + 1) / 2) * 4, 3.5, 0)).Position
				S.kit:Put(p, CFrame.lookAt(here, Vector3.new(other.X, here.Y, other.Z)))
				human.Health = human.MaxHealth
			end
			S.effects:Bonus(p, "duel", { speed = 0, jump = 0 })
		end
	end
	d.phase, d.till = "Ready", os.clock() + S.cfg.ready
	S.card:Show(all(d), "duelgo", { place = "middle", title = S.cfg.prepare, seconds = S.cfg.ready })
	board(d)
end
local function finish(d: Duel, winner: number?)
	duels[d.pad.key] = nil
	stand[d.pad.key] = os.clock() + 4
	local winners = if winner then d.sides[winner] else {}
	local losers = if winner then d.sides[3 - winner] else {}
	for _, p in all(d) do
		of[p], side[p] = nil, nil
		p:SetAttribute("Duel", nil)
		S.effects:Bonus(p, "duel", nil)
		S.card:Hide(p, "duel")
		local won = table.find(winners, p) ~= nil
		if d.stake > 0 and (won or not winner) then
			S.money:Grant(p, "Coins", if winner then d.stake * 2 else d.stake, function(): boolean
				return true
			end)
		end
		if won then
			S.rewards:Count(p, "DuelsWon", 1)
			if #d.pad.gives > 0 then
				S.prizes:Give(p, d.pad.gives, false)
			end
		end
		S.card:Show(p, "duelend", { place = "middle", title = if not winner then S.cfg.draw elseif won then S.cfg.won else S.cfg.lost, about = `{d.points[1]} : {d.points[2]}`, seconds = 3 })
		if d.from[p] and S.kit:Body(p) then
			S.kit:Put(p, d.from[p])
			local _, human = S.kit:Body(p)
			human.Health = human.MaxHealth
		end
	end
	if S.ranks and winner then
		S.ranks:Match(winners, losers)
	end
	S.Over:Fire(winners, losers, d.pad.key)
end
--- A side has won this round of the duel. Own ways to win call this too.
function S:Point(key: string, winner: number)
	local d = duels[key]
	if not d or d.phase ~= "Fight" then
		return
	end
	d.points[winner] += 1
	S.Scored:Fire(key, winner, d.points[1], d.points[2])
	local done = S.rules.winner(d.points, d.pad.best)
	if done then
		d.phase = "Over"
		task.delay(0.8, finish, d, done)
	else
		d.phase, d.till = "Pause", os.clock() + 1.5
		board(d)
	end
end
--- Starts a duel at a place between two lists of players. False when something is in the way.
function S:Begin(key: string, a: { Player }, b: { Player }, stake: number?): boolean
	local pad = pads[key]
	assert(pad, `There is no place {key}`)
	local d: Duel = { pad = pad, sides = { a, b }, out = {}, points = { 0, 0 }, phase = "Ready", till = 0, from = {}, stake = stake or pad.stake, id = last + 1 }
	if duels[key] or not S.rules.ready(#a, #b, pad.size) then
		return false
	end
	for _, p in all(d) do
		if of[p] or not S.kit:Body(p) or not S.Allowed(p) or (d.stake > 0 and (S.money:Balance(p, "Coins") or 0) < d.stake) then
			return false
		end
	end
	last += 1
	local paid: { Player } = {}
	for _, p in all(d) do
		if d.stake > 0 then
			if not S.money:Buy(p, "Coins", d.stake, function(): boolean
				return true
			end) then
				for _, who in paid do
					S.money:Grant(who, "Coins", d.stake, function(): boolean
						return true
					end)
				end
				return false
			end
			table.insert(paid, p)
		end
	end
	duels[key] = d
	for s, team in d.sides do
		for _, p in team do
			of[p], side[p] = d, s
			d.from[p] = (p.Character :: Model):GetPivot()
			p:SetAttribute("Duel", key)
			asks[p] = nil
		end
	end
	place(d)
	S.Began:Fire(key, a, b)
	return true
end
--- Asks somebody for a duel. They see a card and say yes or no.
function S:Ask(p: Player, other: Player): boolean
	if p == other or of[p] or of[other] or not S.Allowed(p) or not S.Allowed(other) or (asks[p] and os.clock() < asks[p].till) then
		return false
	end
	local key: string? = nil
	for _, pad in S.cfg.places do
		if not duels[pad.key] and not key then
			key = pad.key
		end
	end
	if not key then
		S.kit:Say(p, S.cfg.full)
		return false
	end
	asks[p] = { to = other, till = os.clock() + 12 }
	S.card:Show(other, "ask", { place = "bottom", title = `{p.DisplayName} {S.cfg.wants}`, choices = { { key = "yes", text = S.cfg.yes, color = "#4fb85a" }, { key = "no", text = S.cfg.no } }, seconds = 12 }, function(_, answer: string): boolean
		S.card:Hide(other, "ask")
		local open = asks[p]
		asks[p] = nil
		if answer ~= "yes" or not open then
			S.kit:Say(p, `{other.DisplayName} {S.cfg.refused}`)
			return true
		end
		return S:Begin(key :: string, { p }, { other })
	end)
	return true
end
--- Replace it: who may be drawn into a duel.
function S.Allowed(_p: Player): boolean
	return true
end
local function lose(p: Player)
	local d = of[p]
	if not d or d.phase ~= "Fight" or d.out[p] then
		return
	end
	d.out[p] = true
	local s = side[p]
	for _, mate in d.sides[s] do
		if not d.out[mate] then
			return
		end
	end
	S:Point(d.pad.key, 3 - s)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/duels"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.card = ctx.systems["ui/card"]
	S.effects = ctx.systems["core/effects"]
	S.targets = ctx.systems["core/targets"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.labels = ctx.systems["ui/labels"]
	S.ranks = ctx.systems["meta/ranks"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Scored, S.Over = signal.new(), signal.new(), signal.new()
	for _, pad in cfg.places do
		pads[pad.key] = pad
	end
	S.net:Bind("duelask", { who = { kind = "integer", min = 0, max = 9007199254740991 } }, function(p: Player, d: any)
		local other = Players:GetPlayerByUserId(d.who)
		local a, b = S.kit:Body(p), if other then S.kit:Body(other) else nil
		return cfg.ask and other ~= nil and a ~= nil and b ~= nil and (a.Position - b.Position).Magnitude < 20 and S:Ask(p, other)
	end)
	Players.PlayerRemoving:Connect(function(p)
		local d = of[p]
		asks[p] = nil
		if d then
			-- Whoever leaves loses, also the stake. Otherwise everybody would leave.
			d.phase = "Over"
			local winner = 3 - side[p]
			d.points[winner] = S.rules.needs(d.pad.best)
			of[p] = nil
			finish(d, winner)
		end
	end)
end
function S:Start()
	for _, pad in S.cfg.places do
		for i, name in { pad.a, pad.b } do
			if name ~= "" then
				local at = S.kit:Spot(name)
				local disc = S.kit:Part(`Duel_{pad.key}_{i}`, Vector3.new(0.3, 7, 7), at * CFrame.new(0, 0.15, 0) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromHex(if i == 1 then "#e2574c" else "#3f8cff"))
				disc.Shape = Enum.PartType.Cylinder
				S.labels:Set(disc, { title = pad.name, about = if pad.stake > 0 then `{pad.stake} Coins` else nil, height = 6 })
			end
		end
	end
	-- Inside a duel only the two sides count, and nobody from outside reaches in.
	table.insert(S.targets.Rules, 1, function(by: any, who: any): boolean?
		local a, b = of[by], of[who]
		if a or b then
			return a ~= nil and a == b and a.phase == "Fight" and side[by] ~= side[who]
		end
		return nil
	end)
	S.targets.Fell:Connect(function(who: any)
		lose(who)
	end)
	S.kit:Every(0.2, function()
		for _, d in table.clone(duels) do
			if d.phase == "Ready" and os.clock() >= d.till then
				d.phase, d.till = "Fight", os.clock() + d.pad.seconds
				for _, p in all(d) do
					S.effects:Bonus(p, "duel", nil)
				end
				board(d)
			elseif d.phase == "Pause" and os.clock() >= d.till then
				local there = true
				for _, p in all(d) do
					there = there and S.kit:Body(p) ~= nil
				end
				if there then
					place(d)
				elseif os.clock() > d.till + 12 then
					finish(d, nil)
				end
			elseif d.phase == "Fight" then
				if os.clock() >= d.till then
					-- Time is over: whoever is healthier has this round.
					local sum = { 0, 0 }
					for _, p in all(d) do
						local _, human = S.kit:Body(p)
						sum[side[p]] += if human and not d.out[p] then human.Health / human.MaxHealth else 0
					end
					if sum[1] == sum[2] then
						d.phase, d.till = "Pause", os.clock() + 1
					else
						S:Point(d.pad.key, if sum[1] > sum[2] then 1 else 2)
					end
				else
					for _, p in all(d) do
						local root = S.kit:Body(p)
						if root and (root.Position - S.kit:Spot(d.pad.arenaA).Position).Magnitude > S.cfg.leave then
							lose(p)
						end
					end
				end
			end
		end
		for _, pad in S.cfg.places do
			if duels[pad.key] or pad.a == "" or pad.b == "" then
				continue
			end
			local on: { { Player } } = { {}, {} }
			for _, p in Players:GetPlayers() do
				local root = S.kit:Body(p)
				for s, name in { pad.a, pad.b } do
					if root and not of[p] and (root.Position - S.kit:Spot(name).Position).Magnitude < 5.5 then
						table.insert(on[s], p)
					end
				end
			end
			if S.rules.ready(#on[1], #on[2], pad.size) then
				stand[pad.key] = stand[pad.key] or os.clock() + 2
				if os.clock() >= stand[pad.key] then
					stand[pad.key] = nil :: any
					if not S:Begin(pad.key, on[1], on[2]) then
						stand[pad.key] = os.clock() + 4
						for _, team in on do
							for _, p in team do
								S.kit:Say(p, S.cfg.poor)
							end
						end
					end
				end
			elseif stand[pad.key] and os.clock() > stand[pad.key] then
				stand[pad.key] = nil :: any
			end
		end
	end)
end
return S
