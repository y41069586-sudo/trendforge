--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
end
function S:Send(p: Player | "all", text: string, style: string)
	S.net:Send(p, "notice", { text = text, style = style })
end
return S
