--!strict
local S = {} :: any
S.Resets = {}
function S:Count(p: Player): number
	local d = S.save:Get(p)
	return d and d.rebirths or 0
end
function S:Need(p: Player): number
	return S.rules.need(S:Count(p), S.cfg.need, S.cfg.growth)
end
-- The strength factor now, or after `more` further new starts.
function S:Factor(p: Player, more: number?): number
	return S.rules.factor(S:Count(p) + (more or 0), S.cfg.bonus)
end
local function publish(p: Player)
	p:SetAttribute("Rebirths", S:Count(p))
	p:SetAttribute("RebirthNeed", S:Need(p))
end
function S:Try(p: Player): boolean
	if not S.save:Update(p, function(d)
		return S.rules.rebirth(d, S.training.cfg.start, S.cfg, S.Resets)
	end) then
		return false
	end
	S.training:End(p)
	S.training:Show(p)
	publish(p)
	S.Reborn:Fire(p, S:Count(p))
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/rebirth"]
	S.save = ctx.systems["core/save"]
	S.training = ctx.systems["player/training"]
	S.Reborn = ctx.shared["core/signal"].new()
	table.insert(S.training.Factors, function(p: Player)
		return S:Factor(p)
	end)
	ctx.systems["core/net"]:Bind("rebirth", {}, function(p: Player)
		return S:Try(p)
	end)
	S.save.Ready:Connect(publish)
end
return S
