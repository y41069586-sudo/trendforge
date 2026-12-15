--!strict
local S = {} :: any
local handlers: { [string]: any } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.save = ctx.systems["core/save"]
	S.rules = ctx.shared["player/inventory"]
end
function S:Give(p: Player, key: string, n: number)
	return S.save:Update(p, function(d)
		return S.rules.add(d, S.cfg, key, n)
	end)
end
function S:Equip(p: Player, key: string)
	return S.save:Update(p, function(d)
		if not d.items or not d.items[key] then
			return false
		end
		d.equipped = key
		return true
	end)
end
function S:OnUse(key: string, fn: any)
	handlers[key] = fn
end
function S:Use(p: Player, key: string)
	return S.save:Update(p, function(d)
		if not handlers[key] or not S.rules.take(d, key) then
			return false
		end
		return handlers[key](d)
	end)
end
return S
