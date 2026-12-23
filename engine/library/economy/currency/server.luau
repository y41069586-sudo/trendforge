--!strict
local S = {} :: any
local factors: { [Player]: any } = {}
local boosts: { [any]: { [string]: number } } = {}
function S:Balance(p: Player, key: string): number?
	local d = S.save:Get(p)
	if not d then
		return nil
	end
	return (d.wallet and d.wallet[key]) or 0
end
local function publish(p: Player)
	local value = S:Balance(p, "Coins")
	if value then
		p:SetAttribute("Coins", value)
	end
end
function S:Init(cfg: any, ctx: any)
	-- Paid(player, key, price) and Refused(player, key, missing)
	S.Paid = ctx.shared["core/signal"].new()
	S.Refused = ctx.shared["core/signal"].new()
	-- Earned(player, key, amount) after all factors
	S.Earned = ctx.shared["core/signal"].new()
	S.cfg = cfg
	S.save = ctx.systems["core/save"]
	S.rules = ctx.shared["economy/currency"]
	S.save.Ready:Connect(publish)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		factors[p] = nil
		boosts[p] = nil
	end)
end
function S:Multiply(p: Player, key: string, factor: number)
	assert(factor >= 1 and factor <= S.cfg.maxFactor, "bad multiplier")
	factors[p] = factors[p] or {}
	factors[p][key] = factor
end
-- A named factor on everything a player earns, or all of them with "all".
-- Sources multiply. nil or 1 takes the source away again.
function S:Boost(who: Player | "all", source: string, factor: number?)
	boosts[who] = boosts[who] or {}
	boosts[who][source] = if factor and factor > 1 then factor else nil
	for _, p in if who == "all" then game:GetService("Players"):GetPlayers() else { who :: Player } do
		p:SetAttribute("Boost", S:Factor(p, "Coins"))
	end
end
function S:Factor(p: Player, key: string): number
	return S.rules.factor((factors[p] and factors[p][key]) or 1, { boosts.all or {}, boosts[p] or {} }, S.cfg.maxFactor)
end
function S:Earn(p: Player, key: string, n: number)
	local factor = S:Factor(p, key)
	local ok = S.save:Update(p, function(d)
		return S.rules.change(d, key, n, factor, S.cfg, false)
	end)
	if ok then
		publish(p)
		S.Earned:Fire(p, key, math.floor(n * factor))
	end
	return ok
end
-- A gift of an exact amount. `also` marks it as taken in the same change.
function S:Grant(p: Player, key: string, n: number, also: (any) -> boolean)
	local ok = S.save:Update(p, function(d)
		return also(d) == true and S.rules.change(d, key, n, 1, S.cfg, false)
	end)
	if ok then
		publish(p)
	end
	return ok
end
function S:Buy(p: Player, key: string, n: number, grant: any)
	local ok = S.save:Update(p, function(d)
		return S.rules.change(d, key, n, 1, S.cfg, true) and grant(d) == true
	end)
	if ok then
		publish(p)
		S.Paid:Fire(p, key, n)
	else
		local missing = n - (S:Balance(p, key) or 0)
		if missing > 0 then
			S.Refused:Fire(p, key, missing)
		end
	end
	return ok
end
return S
