--!strict
-- Remembers what players did and lets it end accordingly.
local Players = game:GetService("Players")
local S = {} :: any
local facts: { [Player]: { [string]: number } } = {}
local chosen: { [Player]: { [string]: boolean } } = {}
local choices: { [string]: any } = {}
local endings: { [string]: any } = {}
local wanted: { [string]: boolean } = {}
local votes = 0
local function each(who: any): { Player }
	return if who == "all" then Players:GetPlayers() elseif typeof(who) == "table" and not (who :: any).UserId then who else { who }
end
local function keep(p: Player)
	if S.cfg.keeps and facts[p] then
		local own = table.clone(facts[p])
		S.save:Update(p, function(d: any): boolean
			d.endings = d.endings or { found = {} }
			d.endings.facts = own
			return true
		end)
	end
end
--- Adds to a fact.
function S:Note(who: any, fact: string, amount: number?)
	for _, p in each(who) do
		local own = facts[p] or {}
		facts[p] = own
		own[fact] = (own[fact] or 0) + (amount or 1)
		S.Noted:Fire(p, fact, own[fact])
		keep(p)
	end
end
function S:Set(who: any, fact: string, number: number)
	for _, p in each(who) do
		S:Note(p, fact, number - S:Fact(p, fact))
	end
end
function S:Fact(p: Player, fact: string): number
	return (facts[p] or {})[fact] or 0
end
--- Forgets what somebody did, not which endings they have found.
function S:Reset(who: any)
	for _, p in each(who) do
		facts[p], chosen[p] = {}, {}
		keep(p)
	end
end
local function collected(p: Player): { [string]: boolean }
	local d = S.save:Get(p)
	return if d and d.endings then d.endings.found else {}
end
local function show(p: Player)
	local have = collected(p)
	local rows = {}
	for _, one in S.cfg.endings do
		local own = have[one.key] == true
		table.insert(rows, { key = one.key, title = if own then one.title else S.cfg.unknown, about = if own then one.text else one.hint, icon = one.icon, color = if own then one.color else nil })
	end
	S.shelf:Fill(p, "Endings", rows)
end
--- Asks for a decision. Several players vote, one decides alone.
function S:Ask(who: any, key: string): boolean
	local choice = assert(choices[key], "There is no choice " .. key)
	local list = {}
	for _, p in each(who) do
		if choice.again or not (chosen[p] or {})[key] then
			table.insert(list, p)
		end
	end
	if #list == 0 then
		return false
	end
	votes += 1
	local id = "choice" .. votes
	local cast: { [Player]: number } = {}
	local over = false
	local function finish()
		if over then
			return
		end
		local all = {}
		for p, i in cast do
			if p.Parent then
				table.insert(all, i)
			end
		end
		local won = S.rules.vote(all, #choice.options)
		over = true
		S.card:Hide(list, id)
		if not won then
			return
		end
		local option = choice.options[won]
		for _, p in list do
			if p.Parent then
				chosen[p] = chosen[p] or {}
				chosen[p][key] = true
				if option.fact ~= "" then
					S:Note(p, option.fact, option.amount)
				end
				S.Chose:Fire(p, key, option.text)
			end
		end
	end
	local buttons = {}
	for i, option in choice.options do
		table.insert(buttons, { key = tostring(i), text = option.text })
	end
	S.card:Show(list, id, { place = "middle", title = choice.question, choices = buttons, seconds = if #list > 1 then choice.seconds else nil, close = #list == 1 }, function(p: Player, answer: string): boolean
		local i = tonumber(answer)
		if over or not i or not choice.options[i] then
			return false
		end
		cast[p] = i
		for _, other in list do
			if other.Parent and not cast[other] then
				return true
			end
		end
		finish()
		return true
	end)
	if #list > 1 then
		task.delay(choice.seconds, finish)
	end
	return true
end
--- Which ending somebody (or a group) would get now.
function S:Which(who: any): string?
	local all = {}
	for _, p in each(who) do
		table.insert(all, facts[p] or {})
	end
	local one = S.rules.pick(S.cfg.endings, S.rules.together(all))
	return if one then one.key else nil
end
--- Ends the story for somebody or a group. Returns the key of the ending.
function S:Finish(who: any, key: string?): string?
	local list = each(who)
	local got = key or S:Which(list)
	local one = if got then endings[got] else nil
	if not one or #list == 0 then
		return nil
	end
	local wait = 0
	if one.scene ~= "" and S.scenes then
		for _, p in list do
			S.scenes:PlayFor(p, one.scene)
		end
		wait = S.long[one.scene] or 0
	end
	for _, p in list do
		local first = not collected(p)[one.key]
		local function mark(d: any): boolean
			d.endings = d.endings or { found = {} }
			if d.endings.found[one.key] then
				return false
			end
			d.endings.found[one.key] = true
			return true
		end
		if first then
			if #one.gives > 0 then
				S.prizes:Give(p, one.gives, false, mark)
			else
				S.save:Update(p, mark)
			end
			show(p)
		end
		local n = 0
		for _ in collected(p) do
			n += 1
		end
		task.delay(wait, function()
			if p.Parent then
				S.card:Show(p, "ending", { place = "middle", title = one.title, about = one.text, rows = { { text = string.format(S.cfg.count, n, #S.cfg.endings), value = "" } }, choices = { { key = "go", text = S.cfg.go, color = one.color } } }, function(): boolean
					S.card:Hide(p, "ending")
					return true
				end)
			end
		end)
	end
	if S.cfg.restart then
		S:Reset(list)
	end
	S.Ended:Fire(list, one.key)
	return one.key
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["story/endings"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.prizes = ctx.systems["economy/prizes"]
	S.card = ctx.systems["ui/card"]
	S.shelf = ctx.systems["ui/shelf"]
	S.zones = ctx.systems["world/triggers"]
	S.scenes = ctx.systems["camera/sequence"]
	local signal = ctx.shared["core/signal"]
	S.Noted, S.Chose, S.Ended = signal.new(), signal.new(), signal.new()
	for _, one in cfg.choices do
		choices[one.key] = one
	end
	for _, one in cfg.endings do
		endings[one.key] = one
		for _, c in one.when do
			wanted[c.fact] = true
		end
	end
	S.long = {}
	ctx.systems["economy/rewards"].Counted:Connect(function(p: Player, stat: string, amount: number)
		if wanted[stat] then
			S:Note(p, stat, amount)
		end
	end)
	S.shelf:Window("Endings", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(): boolean
		return false
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		if cfg.keeps and d and d.endings and d.endings.facts then
			facts[p] = d.endings.facts
		end
		show(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		facts[p], chosen[p] = nil, nil
	end)
end
function S:Start()
	-- How long a scene runs, so that the card comes after it.
	S.long = if S.scenes then S.scenes:Lengths() else {}
	local function stand(spot: string, label: string, fn: (Player) -> ())
		local part = S.kit:Part("Decision", Vector3.new(2, 2, 2), S.kit:Spot(spot) * CFrame.new(0, 3, 0), Color3.new())
		part.Transparency = 1
		S.zones:Prompt(part, label, fn, 10, 0)
	end
	for _, one in S.cfg.choices do
		if one.spot ~= "" then
			stand(one.spot, one.label, function(p: Player)
				S:Ask(if one.together then Players:GetPlayers() else p, one.key)
			end)
		end
	end
	if S.cfg["end"] ~= "" then
		stand(S.cfg["end"], S.cfg.endLabel, function(p: Player)
			S:Finish(p)
		end)
	end
end
return S
