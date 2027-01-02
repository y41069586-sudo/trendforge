--!strict
-- Who may do which move, how often, and what the others see of it. The body itself
-- is moved by its own device, so it answers at once.
local Players = game:GetService("Players")
local S = {} :: any
local moves: { [string]: any } = {}
type Breath = { have: number, at: number, ready: { [string]: number } }
local breath: { [Player]: Breath } = {}
local given: { [Player]: { [string]: boolean } } = {}
local function of(p: Player): Breath
	local b: Breath = breath[p] or { have = S.cfg.air, at = os.clock(), ready = {} }
	breath[p] = b
	b.have, b.at = S.rules.air(b.have, os.clock() - b.at, S.cfg.air, S.cfg.regain), os.clock()
	return b
end
function S:Has(p: Player, key: string): boolean
	local m = moves[key]
	if not m then
		return false
	end
	local d = S.save:Get(p)
	return (m.price <= 0 and m.level <= 1 and not m.found) or (given[p] or {})[key] == true or (d ~= nil and d.moves ~= nil and d.moves[key] == true) or (m.price <= 0 and m.level > 1 and ((p:GetAttribute("Level") :: number?) or 1) >= m.level)
end
local function tell(p: Player)
	local has = {}
	for key in moves do
		has[key] = S:Has(p, key)
	end
	S.net:Send(p, "moves", { has = has, air = of(p).have })
end
--- Gives a move, for good or only until they leave.
function S:Give(p: Player, key: string, keep: boolean?): boolean
	assert(moves[key], "There is no move " .. key)
	if S:Has(p, key) then
		return false
	end
	if keep == false then
		given[p] = given[p] or {}
		given[p][key] = true
	elseif not S.save:Update(p, function(d: any): boolean
		d.moves = d.moves or {}
		d.moves[key] = true
		return true
	end) then
		return false
	end
	tell(p)
	S.Learned:Fire(p, key)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/moves"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.motion = ctx.systems["player/motion"]
	S.Learned, S.Used = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	for _, m in cfg.moves do
		moves[m.key] = m
	end
	ctx.systems["economy/prizes"]:Kind("move", function(p: Player, key: string, _n: number): boolean
		return S:Give(p, key)
	end)
	local n = { kind = "number", min = -100000, max = 100000 }
	S.net:Bind("move", { key = { kind = "string", max = 24 }, x = n, y = n, z = n }, function(p: Player, d: any)
		local m, root = moves[d.key], S.kit:Body(p)
		if not m or not root or not S:Has(p, d.key) or (S.effects and S.effects:Has(p, "root")) then
			return false
		end
		local b, now = of(p), os.clock()
		-- A little early is the line, not a trick.
		if b.have + 1 < m.cost or now < (b.ready[d.key] or 0) - 0.15 then
			return false
		end
		local at = Vector3.new(d.x, d.y, d.z)
		if m.kind == "grapple" and (at - root.Position).Magnitude > m.power + 20 then
			return false
		end
		b.have -= m.cost
		b.ready[d.key] = now + m.cooldown
		if S.motion and m.kind == "slam" then
			S.motion:Play(p, "smash")
		end
		S.net:Send("all", "moved", { who = p.UserId, key = d.key, at = at })
		S.Used:Fire(p, d.key, at)
		return true
	end, true)
	S.net:Bind("movebuy", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local m = moves[d.key]
		if not m or m.price <= 0 or m.found or ((p:GetAttribute("Level") :: number?) or 1) < m.level then
			return false
		end
		local ok = S.money:Buy(p, "Coins", m.price, function(draft: any): boolean
			draft.moves = draft.moves or {}
			if draft.moves[d.key] then
				return false
			end
			draft.moves[d.key] = true
			return true
		end)
		if ok then
			tell(p)
			S.Learned:Fire(p, d.key)
		end
		return ok
	end, true)
	S.net:Bind("moves", {}, function(p: Player)
		tell(p)
		return true
	end)
	S.effects = ctx.systems["core/effects"]
	S.save.Ready:Connect(tell)
	Players.PlayerRemoving:Connect(function(p)
		breath[p], given[p] = nil, nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p:GetAttributeChangedSignal("Level"):Connect(function()
			tell(p)
		end)
	end)
end
return S
