--!strict
-- Puts the clues into the world and knows who found what.
local Players = game:GetService("Players")
local S = {} :: any
type Thing = { cfg: any, part: BasePart?, model: Instance?, shown: boolean }
local things: { [string]: Thing } = {}
local cases: { [string]: any } = {}
local have: { [Player]: { [string]: boolean } } = {}
local solved: { [Player]: { [string]: boolean } } = {}
local pause: { [Player]: { [string]: number } } = {}
local scanning: { [Player]: boolean } = {}
local function everybody(p: Player): { Player }
	return if S.cfg.shared then Players:GetPlayers() else { p }
end
local function send(p: Player)
	local own = {}
	for key in have[p] or {} do
		table.insert(own, key)
	end
	S.net:Send(p, "clues", { have = own })
end
local function show(p: Player)
	local rows = {}
	for _, one in S.cfg.clues do
		if (have[p] or {})[one.key] then
			table.insert(rows, { key = one.key, title = one.title, about = string.sub(one.text, 1, 60), icon = one.icon, color = one.color, acts = { { key = "read", text = S.cfg.read } } })
		end
	end
	S.shelf:Fill(p, "Clues", rows)
end
local function read(p: Player, key: string, line: string?)
	local one = things[key].cfg
	S.card:Show(p, "clue", { place = "middle", title = one.title, about = one.text, rows = if line then { { text = line, value = "" } } else nil, choices = { { key = "ok", text = S.cfg.close } } }, function(): boolean
		S.card:Hide(p, "clue")
		return true
	end)
end
function S:Has(p: Player, key: string): boolean
	return (have[p] or {})[key] == true
end
--- Somebody finds a clue, in the world or because the game gives it.
function S:Find(p: Player, key: string): boolean
	local one = assert(things[key], "There is no clue " .. key)
	if S:Has(p, key) then
		return false
	end
	for _, who in everybody(p) do
		have[who] = have[who] or {}
		have[who][key] = true
		if S.cfg.keeps then
			S.save:Update(who, function(d: any): boolean
				d.clues = d.clues or { have = {}, solved = {} }
				d.clues.have[key] = true
				return true
			end)
		end
		send(who)
		show(who)
	end
	local n = 0
	for _ in have[p] do
		n += 1
	end
	S.rewards:Count(p, "Clues", 1)
	if #one.cfg.gives > 0 then
		S.prizes:Give(p, one.cfg.gives, false)
	end
	read(p, key, string.format(S.cfg.count, n, #S.cfg.clues))
	S.Found:Fire(p, key, n, #S.cfg.clues)
	if n == #S.cfg.clues then
		S.All:Fire(p)
	end
	return true
end
--- The scanner: shows hidden clues to whoever holds it.
function S:Scan(p: Player, on: boolean)
	scanning[p] = if on then true else nil
	p:SetAttribute("Scanning", if on then true else nil)
end
--- Takes a clue out of the world until :Place puts it somewhere.
function S:Hide(key: string)
	local one = things[key]
	if one.model then
		one.model:Destroy()
		one.model, one.part = nil, nil
	end
end
--- Lays a clue somewhere, also a second time for a new round.
function S:Place(key: string, spot: string)
	local one = assert(things[key], "There is no clue " .. key)
	S:Hide(key)
	local at = S.kit:Spot(spot)
	local part: BasePart
	if one.cfg.model ~= "" then
		local model = S.kit:Make(one.cfg.model, at, one.cfg.scale, false)
		one.model, part = model, model.PrimaryPart
	else
		part = S.kit:Part("Clue", Vector3.new(1.4, 0.06, 1.9) * one.cfg.scale, at * CFrame.new(0, 0.1, 0) * CFrame.Angles(0, 0.5, 0), Color3.fromHex(one.cfg.color))
		one.model = part
	end
	one.part = part
	local thing = one.model :: Instance
	thing:SetAttribute("Clue", key)
	thing:SetAttribute("ClueHidden", one.cfg.hidden)
	game:GetService("CollectionService"):AddTag(thing, "Clue")
	S.zones:Prompt(part, one.cfg.label, function(p: Player)
		if not one.cfg.hidden or scanning[p] then
			S:Find(p, key)
		end
	end, 9, 0)
end
--- Asks what it all means.
function S:Open(p: Player, key: string): boolean
	local case = assert(cases[key], "There is no case " .. key)
	if (solved[p] or {})[key] then
		return false
	end
	local lacks = S.rules.lacks(case, have[p] or {})
	if lacks > 0 then
		S.kit:Say(p, string.format(S.cfg.missing, lacks))
		return false
	end
	local till = (pause[p] or {})[key]
	if till and os.clock() < till then
		S.kit:Say(p, case.wrong)
		return false
	end
	local buttons = {}
	for i, text in case.options do
		table.insert(buttons, { key = tostring(i), text = text })
	end
	S.card:Show(p, "case", { place = "middle", title = case.question, choices = if #buttons > 0 then buttons else nil, field = if #buttons == 0 then "" else nil, close = true }, function(_: Player, answer: string): boolean
		local words = if #buttons > 0 then case.options[tonumber(answer) or 0] else answer
		if not words then
			return false
		end
		S.card:Hide(p, "case")
		if not S.rules.same(words, case.answer) then
			pause[p] = pause[p] or {}
			pause[p][key] = os.clock() + case.wait
			S.kit:Say(p, case.wrong)
			S.Wrong:Fire(p, key, words)
			return false
		end
		for _, who in everybody(p) do
			if not (solved[who] or {})[key] then
				solved[who] = solved[who] or {}
				solved[who][key] = true
				if S.cfg.keeps then
					S.save:Update(who, function(d: any): boolean
						d.clues = d.clues or { have = {}, solved = {} }
						d.clues.solved[key] = true
						return true
					end)
				end
				if #case.gives > 0 then
					S.prizes:Give(who, case.gives, false)
				end
				S.kit:Say(who, case.right)
				S.Solved:Fire(who, key)
			end
		end
		return true
	end)
	return true
end
local function lay()
	local lists, keys = {}, {}
	for _, one in S.cfg.clues do
		if one.spot ~= "" then
			table.insert(lists, string.split(one.spot, " "))
			table.insert(keys, one.key)
		end
	end
	for i, spot in S.rules.hide(lists, math.random) do
		S:Place(keys[i], spot)
	end
end
--- A new round: nobody has anything, and everything lies somewhere else.
function S:Reset()
	for _, p in Players:GetPlayers() do
		have[p], solved[p], pause[p] = {}, {}, {}
		if S.cfg.keeps then
			S.save:Update(p, function(d: any): boolean
				d.clues = nil
				return true
			end)
		end
		send(p)
		show(p)
	end
	lay()
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["story/clues"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	S.shelf = ctx.systems["ui/shelf"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Found, S.Solved, S.Wrong, S.All = signal.new(), signal.new(), signal.new(), signal.new()
	S.rewards:Track("Clues")
	for _, one in cfg.clues do
		things[one.key] = { cfg = one, part = nil, model = nil, shown = false }
	end
	for _, one in cfg.cases do
		cases[one.key] = one
	end
	S.shelf:Window("Clues", { label = cfg.label, icon = cfg.icon, order = cfg.order }, function(p: Player, row: string): boolean
		read(p, row)
		return true
	end)
	S.net:Bind("scan", { on = { kind = "boolean" } }, function(p: Player, d: any): boolean
		if not cfg.scanner and not p:GetAttribute("Scanner") then
			return false
		end
		S:Scan(p, d.on)
		return true
	end)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		have[p] = if cfg.keeps and d and d.clues then d.clues.have else {}
		solved[p] = if cfg.keeps and d and d.clues then d.clues.solved else {}
		-- Who comes later into a group knows what the group knows.
		for other in if cfg.shared then have else {} do
			for key in have[other] do
				have[p][key] = true
			end
		end
		send(p)
		show(p)
	end)
	Players.PlayerRemoving:Connect(function(p)
		have[p], solved[p], pause[p], scanning[p] = nil, nil, nil, nil
	end)
end
function S:Start()
	lay()
	for _, one in S.cfg.cases do
		if one.spot ~= "" then
			local part = S.kit:Part("Case", Vector3.new(2, 2, 2), S.kit:Spot(one.spot) * CFrame.new(0, 3, 0), Color3.new())
			part.Transparency = 1
			S.zones:Prompt(part, one.label, function(p: Player)
				S:Open(p, one.key)
			end, 10, 0)
		end
	end
end
return S
