--!strict
-- Who beat whom, helpers, rows of wins and what they are worth.
local Players = game:GetService("Players")
local S = {} :: any
local streaks: { [Player]: number } = {}
local helped: { [any]: { [Player]: number } } = {}
function S:Streak(p: Player): number
	return streaks[p] or 0
end
--- Everything at zero, for a new round.
function S:Reset(p: Player?)
	for _, q in if p then { p } else Players:GetPlayers() do
		streaks[q] = 0
		for _, key in { "KOs", "Falls", "Helps", "Streak" } do
			q:SetAttribute(key, 0)
		end
		if S.labels then
			S.labels:Title(q, "streak", nil)
		end
	end
end
local function add(p: Player, key: string, n: number)
	p:SetAttribute(key, ((p:GetAttribute(key) :: number?) or 0) + n)
end
local function pay(p: Player, n: number)
	if n > 0 then
		S.money:Earn(p, "Coins", n)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/streaks"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.money = ctx.systems["economy/currency"]
	S.rewards = ctx.systems["economy/rewards"]
	S.labels = ctx.systems["ui/labels"]
	S.effects = ctx.systems["core/effects"]
	S.Reached = ctx.shared["core/signal"].new()
	local targets = ctx.systems["core/targets"]
	targets.Hurted:Connect(function(who: any, _amount: number, by: any)
		if by and by:IsA("Player") and (who:IsA("Player") or cfg.enemies) then
			helped[who] = helped[who] or {}
			helped[who][by] = os.clock()
		end
	end)
	targets.Fell:Connect(function(who: any, by: any, kind: string)
		local helpers = helped[who] or {}
		helped[who] = nil
		local person = who:IsA("Player")
		if not person and not cfg.enemies then
			return
		end
		local ended = 0
		if person then
			ended = streaks[who] or 0
			streaks[who] = 0
			add(who, "Falls", 1)
			who:SetAttribute("Streak", 0)
			if S.labels then
				S.labels:Title(who, "streak", nil)
			end
		end
		local hero = if by and by:IsA("Player") and by ~= who then by else nil
		if hero then
			streaks[hero] = (streaks[hero] or 0) + 1
			add(hero, "KOs", 1)
			hero:SetAttribute("Streak", streaks[hero])
			local bounty = S.rules.bounty(ended, cfg.bounty, cfg.bounty * 20)
			pay(hero, cfg.pay + bounty)
			if S.rewards then
				S.rewards:Count(hero, "KOs", 1)
			end
			local name = S.rules.name(cfg.names, streaks[hero])
			if name then
				if S.labels then
					S.labels:Title(hero, "streak", `{name.text} {streaks[hero]}`, name.tone, 3)
				end
				if name.at == streaks[hero] then
					pay(hero, name.coins)
					if name.effect ~= "" and S.effects then
						S.effects:Give(hero, name.effect, nil, hero)
					end
					S.Reached:Fire(hero, name.text, streaks[hero])
				end
			end
		end
		for p, at in helpers do
			if p ~= hero and p ~= who and p.Parent == Players and os.clock() - at < 12 then
				add(p, "Helps", 1)
				pay(p, math.floor(cfg.pay * cfg.help))
			end
		end
		if cfg.feed and person then
			S.net:Send("all", "feed", { who = who.DisplayName, by = if hero then hero.DisplayName else "", kind = kind, mine = if hero then hero.UserId else 0, streak = if hero then streaks[hero] else 0 })
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		streaks[p] = nil
		helped[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		S:Reset(p)
	end)
end
return S
