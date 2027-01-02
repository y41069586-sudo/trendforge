--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/models"]
	S.skin = ctx.systems["world/skin"]
	S.book = ctx.models or (ctx.world and ctx.world.site and ctx.world.site.models) or {}
end
function S:Make(name: string, options: any): Model
	local model = S.rules.build(assert(S.book[name], "Unknown model " .. name), options)
	S.skin:Mark(model, name, options)
	return model
end
--- How wide a model stands on the ground at scale 1.
function S:Span(name: string): number
	return S.rules.span(assert(S.book[name], "Unknown model " .. name))
end
return S
