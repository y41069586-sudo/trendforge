--!strict
-- Cards on the screen, told from the server: no screen code for a new mechanic.
local Players = game:GetService("Players")
local S = {} :: any
type Shown = { spec: any, answer: ((Player, string) -> any)?, mark: number }
local own: { [Player]: { [string]: Shown } } = {}
local common: { [string]: Shown } = {}
local marks = 0
local function send(p: Player, id: string, spec: any?)
	S.net:Send(p, "card", { id = id, spec = spec })
end
local function put(p: Player, id: string, one: Shown?)
	own[p] = own[p] or {}
	own[p][id] = one :: any
	send(p, id, one and one.spec)
end
local function each(to: any): { Player }
	return if to == "all" then Players:GetPlayers() elseif typeof(to) == "table" and not (to :: any).UserId then to else { to }
end
--- Shows a card to a player, a list of players or "all" (then also to whoever comes later).
--- answer(player, key) is called for a button or typed words and says true when it counted.
function S:Show(to: any, id: string, spec: any, answer: ((Player, string) -> any)?)
	marks += 1
	local card = table.clone(spec)
	card.place = card.place or "top"
	if card.seconds then
		card.till = workspace:GetServerTimeNow() + card.seconds
	end
	local one: Shown = { spec = card, answer = answer, mark = marks }
	if to == "all" then
		-- Every device knows: this one waits while somebody reads a card of their own.
		card.common = true
		common[id] = one
	end
	local list = each(to)
	for _, p in list do
		put(p, id, one)
	end
	if card.seconds then
		local mark = marks
		task.delay(card.seconds, function()
			if common[id] and common[id].mark == mark then
				common[id] = nil
			end
			for _, p in Players:GetPlayers() do
				if own[p] and own[p][id] and own[p][id].mark == mark then
					put(p, id, nil)
				end
			end
		end)
	end
end
function S:Hide(to: any, id: string)
	if to == "all" then
		common[id] = nil
	end
	for _, p in each(to) do
		if own[p] and own[p][id] then
			put(p, id, nil)
		end
	end
end
--- What somebody sees under this id, or nil.
function S:Get(p: Player, id: string): any
	return own[p] and own[p][id] and own[p][id].spec
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.rules = ctx.shared["ui/card"]
	S.Chosen = ctx.shared["core/signal"].new()
	S.net:Bind("card", { id = { kind = "string", max = 40 }, key = { kind = "string", max = 80 } }, function(p: Player, d: any)
		local one = own[p] and own[p][d.id]
		if not one or not S.rules.allowed(one.spec, d.key) then
			return false
		end
		if d.key == "close" and one.spec.close then
			put(p, d.id, nil)
			return true
		end
		S.Chosen:Fire(p, d.id, d.key)
		return if one.answer then one.answer(p, d.key) == true else true
	end, true)
	S.net:Bind("cards", {}, function(p: Player)
		own[p] = own[p] or {}
		for id, one in common do
			own[p][id] = own[p][id] or one
		end
		for id, one in own[p] do
			send(p, id, one.spec)
		end
		return true
	end, true)
	Players.PlayerRemoving:Connect(function(p)
		own[p] = nil
	end)
end
return S
