--!strict
-- A rating that says how good somebody plays. Only the server counts it.
local S = {} :: any
--- The rating now. Whoever never played has the start value.
function S:Rating(p: Player): number
	local d = S.save:Get(p)
	return d and d.rating or S.cfg.start
end
--- The division: its entry of the config and its number.
function S:Division(p: Player): (any, number)
	local at = S.rules.division(S.cfg.divisions, S:Rating(p))
	return S.cfg.divisions[at], at
end
local function show(p: Player)
	local division = S:Division(p)
	p:SetAttribute("Rating", S:Rating(p))
	p:SetAttribute("Division", division.name)
	S.labels:Title(p, "rank", division.name, division.color, 3)
end
local function change(p: Player, by: number)
	local _, before = S:Division(p)
	S.save:Update(p, function(d: any): boolean
		d.rating = math.max(S.cfg.floor, (d.rating or S.cfg.start) + by)
		d.ratingBest = math.max(d.ratingBest or 0, d.rating)
		return true
	end)
	local division, at = S:Division(p)
	show(p)
	if at > before then
		S.kit:Say(p, `{S.cfg.up} {division.name}`, "chapter")
		if S.cfg.divisions[at].gives and #S.cfg.divisions[at].gives > 0 then
			-- Each division pays once, falling and climbing again earns nothing.
			S.prizes:Give(p, division.gives, false, function(d: any): boolean
				d.divisions = d.divisions or {}
				if d.divisions[division.key] then
					return false
				end
				d.divisions[division.key] = true
				return true
			end)
		end
		S.Promoted:Fire(p, division.key, at)
	else
		S.kit:Say(p, `{if by >= 0 then "+" else ""}{by} {S.cfg.label}`, "toast")
	end
	S.Changed:Fire(p, S:Rating(p), by)
end
--- A match is over. winners and losers are lists of players, draw true when nobody won.
--- Games of very few seconds or against oneself should not be reported.
function S:Match(winners: { Player }, losers: { Player }, draw: boolean?)
	if #winners == 0 or #losers == 0 then
		return
	end
	local function of(list: { Player }): number
		local all: { number } = {}
		for _, p in list do
			table.insert(all, (S:Rating(p)))
		end
		return S.rules.mean(all)
	end
	local a, b = of(winners), of(losers)
	local by = S.rules.gain(a, b, S.cfg.swing, if draw then 0.5 else 1)
	for _, p in winners do
		change(p, by)
	end
	for _, p in losers do
		change(p, -by)
	end
end
--- Pairs players of like rating. waiting: {who, since}.
function S:Pairs(waiting: { any }): { { Player } }
	local list = {}
	for _, one in waiting do
		table.insert(list, { who = one.who, since = one.since, rating = S:Rating(one.who) })
	end
	return S.rules.pairs(list, os.clock(), S.cfg.width)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["meta/ranks"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.labels = ctx.systems["ui/labels"]
	S.prizes = ctx.systems["economy/prizes"]
	S.Changed, S.Promoted = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
	S.save.Ready:Connect(show)
end
return S
