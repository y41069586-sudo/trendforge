--!strict
local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")
local S = {} :: any
type Session = { players: { Player }, deal: any }
local sessions: { [Player]: Session } = {}
-- asked[a][b]: a wants to trade with b
local asked: { [Player]: { [Player]: boolean } } = {}
local allowed: { [Player]: boolean } = {}

local function slots(d: any): number
	return d.slots or S.pens.cfg.slots
end
local function describe(find: any): any
	local kind = S.pens:Kind(find)
	return {
		name = (if find.coat then find.coat .. " " else "") .. kind.name,
		tier = kind.tier,
		income = S.finds.value(S.pens.cfg.kinds, find),
	}
end
local function side(session: Session, p: Player): number
	return if session.players[1] == p then 1 else 2
end
local function show(session: Session)
	for i, p in session.players do
		local d = S.save:Get(p)
		if not d then
			continue
		end
		local other = 3 - i
		local mine, theirs = {}, {}
		for index, find in S.finds.read(d.pen) do
			local item = describe(find)
			item.index = index
			item.given = session.deal.give[i][index] ~= nil
			table.insert(mine, item)
		end
		for _, find in session.deal.give[other] do
			table.insert(theirs, describe(find))
		end
		S.net:Send(p, "trade", {
			with = session.players[other].DisplayName,
			mine = mine,
			theirs = theirs,
			ready = session.deal.ready[i],
			their = session.deal.ready[other],
			version = session.deal.version,
		})
	end
end
local function close(session: Session, why: string)
	for _, p in session.players do
		sessions[p] = nil
		S.net:Send(p, "trade", { over = why })
	end
end
local function finish(session: Session)
	local a, b = session.players[1], session.players[2]
	local deal = session.deal
	local function list(give: any): { any }
		local out = {}
		for _, find in give do
			table.insert(out, find)
		end
		return out
	end
	local function move(p: Player, i: number, undo: any): boolean
		return S.save:Update(p, function(d)
			if undo then
				d.pen, d.found = undo.pen, undo.found
				return true
			end
			local pen = S.rules.exchange(S.finds.read(d.pen), deal.give[i], list(deal.give[3 - i]), slots(d))
			if not pen then
				return false
			end
			d.pen = S.finds.write(pen)
			d.found = d.found or {}
			for _, find in deal.give[3 - i] do
				d.found[tostring(find.kind)] = true
			end
			return true
		end)
	end
	local before = S.save:Get(a)
	local kept = before and { pen = before.pen, found = before.found }
	if not move(a, 1) then
		return close(session, "Not enough room")
	end
	if not move(b, 2) then
		move(a, 1, kept)
		return close(session, "Not enough room")
	end
	close(session, "Done")
	for _, p in session.players do
		S.pens:Redraw(p)
		-- Written at once, so a crash cannot give one side both.
		task.spawn(function()
			S.save:Commit(p, function()
				return true
			end)
		end)
	end
	S.Traded:Fire(a, b)
end
local function find(user: number): Player?
	for _, p in Players:GetPlayers() do
		if p.UserId == user then
			return p
		end
	end
	return nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/trade"]
	S.finds = ctx.shared["economy/collection"]
	S.save = ctx.systems["core/save"]
	S.net = ctx.systems["core/net"]
	S.pens = ctx.systems["economy/collection"]
	S.Traded = ctx.shared["core/signal"].new()
	local id = { kind = "integer", min = -1e6, max = 1e14 }
	-- Asking somebody who already asked starts the trade.
	S.net:Bind("trade.ask", { user = id }, function(p: Player, data: any)
		local other = find(data.user)
		if not other or other == p or sessions[p] or sessions[other] or not allowed[p] or not allowed[other] then
			return false
		end
		if asked[other] and asked[other][p] then
			asked[p], asked[other] = nil :: any, nil :: any
			local session: Session = { players = { other, p }, deal = S.rules.deal(os.clock()) }
			sessions[p], sessions[other] = session, session
			show(session)
			return true
		end
		asked[p] = asked[p] or {}
		asked[p][other] = true
		S.net:Send(other, "trade", { from = p.UserId, name = p.DisplayName })
		return true
	end)
	S.net:Bind("trade.put", { index = { kind = "integer", min = 1, max = 60 }, on = { kind = "boolean" } }, function(p: Player, data: any)
		local session = sessions[p]
		local d = S.save:Get(p)
		if not session or not d then
			return false
		end
		local item = S.finds.read(d.pen)[data.index]
		if not item then
			return false
		end
		local ok = S.rules.put(session.deal, side(session, p), data.index, if data.on then item else nil, cfg.items, os.clock())
		if ok then
			show(session)
		end
		return ok
	end)
	S.net:Bind("trade.ready", { version = { kind = "integer", min = 1, max = 1e9 } }, function(p: Player, data: any)
		local session = sessions[p]
		if not session or not S.rules.agree(session.deal, side(session, p), data.version, os.clock(), cfg.pause) then
			return false
		end
		if session.deal.ready[1] and session.deal.ready[2] then
			finish(session)
		else
			show(session)
		end
		return true
	end)
	S.net:Bind("trade.leave", {}, function(p: Player)
		local session = sessions[p]
		if session then
			close(session, "Trade ended")
		end
		return session ~= nil
	end)
	Players.PlayerRemoving:Connect(function(p)
		if sessions[p] then
			close(sessions[p], "Trade ended")
		end
		asked[p] = nil
		allowed[p] = nil
		for _, list in asked do
			list[p] = nil
		end
	end)
	S.save.Ready:Connect(function(p: Player)
		local ok, info = pcall(function()
			return PolicyService:GetPolicyInfoForPlayerAsync(p)
		end)
		if p.Parent == Players then
			allowed[p] = ok and info.IsPaidItemTradingAllowed == true
			p:SetAttribute("CanTrade", allowed[p])
		end
	end)
end
return S
