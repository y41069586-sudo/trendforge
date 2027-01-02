--!strict
-- One way to give something, whatever it is. Blocks add their own kinds.
local S = {} :: any
type Giver = (Player, string, number) -> boolean?
local kinds: { [string]: Giver } = {}
--- A new kind of prize: give(player, key, amount) returns false when it cannot be had.
function S:Kind(kind: string, give: Giver)
	kinds[kind] = give
end
function S:Knows(kind: string): boolean
	return kinds[kind] ~= nil
end
function S:Words(list: { any }): string
	return S.rules.words(S.cfg.looks, list)
end
--- Gives a list of {kind, key, amount}. mark(profile) marks it as taken first, so nothing is given twice.
--- title is shown over the prizes, quiet with false. Returns false when mark refused.
function S:Give(p: Player, list: { any }, title: (string | boolean)?, mark: ((any) -> boolean)?): boolean
	if mark and not S.save:Update(p, mark) then
		return false
	end
	local got = {}
	for _, prize in list do
		local give = kinds[prize.kind]
		if not give then
			warn(`[economy/prizes] There is no prize of the kind {prize.kind}`)
			continue
		end
		if give(p, prize.key, prize.amount) == false then
			-- What does not fit any more is paid out instead of being lost.
			if S.cfg.instead > 0 then
				kinds.coins(p, "", S.cfg.instead)
				table.insert(got, { kind = "coins", key = "", amount = S.cfg.instead })
			end
		else
			table.insert(got, { kind = prize.kind, key = prize.key, amount = prize.amount })
		end
	end
	S.Given:Fire(p, got)
	if title ~= false and #got > 0 then
		S.net:Send(p, "prizes", { list = got, title = if type(title) == "string" then title else "" })
	end
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/prizes"]
	S.net = ctx.systems["core/net"]
	S.save = ctx.systems["core/save"]
	S.Given = ctx.shared["core/signal"].new()
	local money, bag, effects = ctx.systems["economy/currency"], ctx.systems["player/inventory"], ctx.systems["core/effects"]
	kinds.coins = function(p: Player, key: string, n: number): boolean
		return money:Grant(p, if key == "" then "Coins" else key, math.floor(n), function()
			return true
		end)
	end
	kinds.item = function(p: Player, key: string, n: number): boolean
		return bag:Give(p, key, math.floor(n))
	end
	kinds.effect = function(p: Player, key: string, n: number): boolean
		return effects:Give(p, key, if n > 1 then n else nil)
	end
	-- Blocks that came into the game can be given too.
	local more: { [string]: string } = { blade = "combat/melee", gun = "combat/guns", power = "combat/powers" }
	for kind, id in more do
		local system = ctx.systems[id]
		if system then
			kinds[kind] = function(p: Player, key: string): boolean
				return system:Give(p, key)
			end
		end
	end
	local levels = ctx.systems["player/levels"]
	if levels then
		kinds.points = function(p: Player, _key: string, n: number): boolean
			levels:Give(p, n)
			return true
		end
	end
end
return S
