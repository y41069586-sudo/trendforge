--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/models"]
	S.book = ctx.world and ctx.world.site and ctx.world.site.models or {}
end
function S:Make(name: string, options: any): Model
	return S.rules.build(assert(S.book[name], "Unknown model " .. name), options)
end
return S
