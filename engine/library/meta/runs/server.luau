--!strict
-- One run from its start to its end: cards make it stronger, only a little stays.
local Players = game:GetService("Players")
local S = {} :: any
type Run = { have: { [string]: number }, score: number, offer: { any }?, till: number, open: number, from: number }
local runs: { [Player]: Run } = {}
local cards: { [string]: any } = {}
local has: { [string]: string } = { power = "combat/powers", gun = "combat/guns", blade = "combat/melee" }
local dice = Random.new()
local function tell(p: Player)
	local r = runs[p]
	p:SetAttribute("RunScore", if r then r.score else nil)
	local keys = {}
	for _, card in if r and r.offer then r.offer else {} do
		table.insert(keys, card.key)
	end
	S.net:Send(p, "run", { on = r ~= nil, have = if r then r.have else {}, offer = keys, left = if r and r.offer then r.till - os.clock() else 0 })
end
function S:On(p: Player): boolean
	return runs[p] ~= nil
end
function S:Have(p: Player, key: string): number
	return if runs[p] then runs[p].have[key] or 0 else 0
end
--- Starts a run from nothing.
function S:Begin(p: Player)
	runs[p] = { have = {}, score = 0, till = 0, open = 0, from = os.clock() }
	S.effects:Bonus(p, "run", nil)
	S.Began:Fire(p)
	tell(p)
end
local function offer(p: Player, r: Run)
	local list = S.rules.draw(S.cfg.cards, r.have, S.cfg.choices, S.pick, function()
		return dice:NextNumber()
	end)
	if #list == 0 then
		r.open = 0
		return
	end
	r.open -= 1
	r.offer, r.till = list, os.clock() + S.cfg.wait
	if S.cfg.safe then
		S.effects:Give(p, "immune", S.cfg.wait, p)
	end
	tell(p)
end
--- Lets a player choose a card. Several offers wait for each other.
function S:Offer(p: Player)
	local r = runs[p]
	if r then
		r.open += 1
		if not r.offer then
			offer(p, r)
		end
	end
end
function S:Choose(p: Player, key: string): boolean
	local r = runs[p]
	for _, card in if r and r.offer then r.offer else {} do
		if card.key == key then
			r.offer = nil
			r.have[key] = (r.have[key] or 0) + 1
			if S.cfg.safe then
				S.effects:Clear(p, "immune")
			end
			S.effects:Bonus(p, "run", S.rules.total(S.cfg.cards, r.have))
			if card.gives.key ~= "" then
				S.prizes:Give(p, { card.gives }, false)
			end
			S.Chosen:Fire(p, key, r.have[key])
			if r.open > 0 then
				offer(p, r)
			end
			tell(p)
			return true
		end
	end
	return false
end
--- Ends a run and pays what stays.
function S:Finish(p: Player, won: boolean?)
	local r = runs[p]
	if not r then
		return
	end
	runs[p] = nil
	S.effects:Bonus(p, "run", nil)
	for _, card in S.cfg.cards do
		for kind, id in has do
			if r.have[card.key] and card.gives.kind == kind and card.gives.key ~= "" and S.systems[id] then
				S.systems[id]:Take(p, card.gives.key)
			end
		end
	end
	local pay = math.floor(r.score * S.cfg.per) + (if won then S.cfg.bonus else 0)
	local best = 0
	S.save:Update(p, function(d: any): boolean
		d.bestRun = math.max(d.bestRun or 0, r.score)
		best = d.bestRun
		return true
	end)
	if pay > 0 then
		S.prizes:Give(p, { { kind = "coins", key = S.cfg.currency, amount = pay } }, if won then S.cfg.won else S.cfg.over)
	end
	if S.rewards then
		S.rewards:Count(p, "Runs", 1)
	end
	tell(p)
	S.net:Send(p, "runend", { score = r.score, best = best, won = won == true, seconds = math.floor(os.clock() - r.from) })
	S.Ended:Fire(p, r.score, won == true)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["meta/runs"]
	S.pick = ctx.shared["core/kit"].pick
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.effects = ctx.systems["core/effects"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Chosen, S.Ended = signal.new(), signal.new(), signal.new()
	for _, card in cfg.cards do
		cards[card.key] = card
	end
	S.net:Bind("runcard", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		return S:Choose(p, d.key)
	end, true)
	local since: { [Player]: number } = {}
	S.rewards.Counted:Connect(function(p: Player, stat: string, n: number)
		local r = runs[p]
		if r and stat == cfg.stat then
			r.score += n
			since[p] = (since[p] or 0) + n
			while since[p] >= cfg.every do
				since[p] -= cfg.every
				S:Offer(p)
			end
			p:SetAttribute("RunScore", r.score)
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		S:Finish(p, false)
		since[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		local function body(character: Model)
			local human = character:WaitForChild("Humanoid", 10) :: Humanoid?
			if human then
				human.Died:Once(function()
					S:Finish(p, false)
				end)
			end
			if S.cfg.auto then
				S:Begin(p)
				for _ = 1, S.cfg.first do
					S:Offer(p)
				end
			end
		end
		p.CharacterAdded:Connect(body)
		if p.Character then
			body(p.Character)
		end
	end)
	S.kit:Every(0.25, function()
		for p, r in runs do
			-- Whoever does not choose gets one, a run never stands still.
			if r.offer and os.clock() >= r.till then
				S:Choose(p, r.offer[dice:NextInteger(1, #r.offer)].key)
			end
		end
	end)
end
return S
