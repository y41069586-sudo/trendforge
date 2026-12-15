--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
end
function S:Tag(id: number, ranged: boolean)
	S.net:Request("tag", { id = id, ranged = ranged })
end
return S
