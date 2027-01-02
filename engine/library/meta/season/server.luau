--!strict
-- A track of prizes for a season, one row for everybody and one for a pass.
local S = {} :: any
local worth: { [string]: number } = {}
local till: number? = nil
local function running(): boolean
	return till == nil or os.time() < till
end
local function state(d: any): any
	local s = d.season
	if not s or s.key ~= S.cfg.key then
		-- A new season starts at the beginning, old prizes stay with the player.
		s = { key = S.cfg.key, points = 0, free = {}, paid = {} }
		d.season = s
	end
	return s
end
function S:Paid(p: Player): boolean
	return S.cfg.pass ~= "" and S.passes ~= nil and S.passes:Owns(p, S.cfg.pass)
end
local function tell(p: Player)
	local d = S.save:Get(p)
	if d then
		local s = state(d)
		local level = S.rules.level(s.points, S.cfg.per, #S.cfg.levels)
		p:SetAttribute("SeasonLevel", level)
		-- Keys of a list with gaps would change on the way, so words are sent.
		local got = {}
		for _, row in { "free", "paid" } do
			for i in s[row] do
				table.insert(got, row .. i)
			end
		end
		S.net:Send(p, "season", { points = s.points, got = got, paid = S:Paid(p), left = if till then till - os.time() else 0 })
	end
end
function S:Level(p: Player): number
	local d = S.save:Get(p)
	return if d then (S.rules.level(state(d).points, S.cfg.per, #S.cfg.levels)) else 0
end
function S:Add(p: Player, points: number): boolean
	if not running() or points <= 0 then
		return false
	end
	local before = S:Level(p)
	local ok = S.save:Update(p, function(d: any): boolean
		state(d).points += points
		return true
	end)
	if ok and S:Level(p) > before then
		S.Reached:Fire(p, S:Level(p))
		tell(p)
	end
	return ok
end
function S:Claim(p: Player, level: number, row: string): boolean
	local step = S.cfg.levels[level]
	local prize = step and step[row]
	if not prize or prize.amount <= 0 or S:Level(p) < level or (row == "paid" and not S:Paid(p)) then
		return false
	end
	local ok = S.prizes:Give(p, { prize }, S.cfg.label, function(d: any): boolean
		local s = state(d)
		if s[row]["l" .. level] then
			return false
		end
		s[row]["l" .. level] = true
		return true
	end)
	if ok then
		tell(p)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/season"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.kit = ctx.systems["core/kit"]
	S.prizes = ctx.systems["economy/prizes"]
	S.passes = ctx.systems["monetization/passes"]
	S.Reached = ctx.shared["core/signal"].new()
	till = S.rules.ends(cfg.ends)
	for _, one in cfg.points do
		worth[one.stat] = one.points
	end
	local waiting: { [Player]: number } = {}
	ctx.systems["economy/rewards"].Counted:Connect(function(p: Player, stat: string, n: number)
		if worth[stat] then
			waiting[p] = (waiting[p] or 0) + worth[stat] * n
		end
	end)
	S.kit:Every(1, function()
		for p, n in waiting do
			waiting[p] = nil
			if p.Parent then
				S:Add(p, n)
			end
		end
	end)
	S.net:Bind("seasontake", { level = { kind = "integer", min = 1, max = 100 }, paid = { kind = "boolean" } }, function(p: Player, d: any)
		return S:Claim(p, d.level, if d.paid then "paid" else "free")
	end, true)
	S.net:Bind("seasonlook", {}, function(p: Player)
		tell(p)
		return true
	end, true)
	S.save.Ready:Connect(tell)
end
return S
