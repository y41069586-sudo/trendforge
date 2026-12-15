--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.Line = ctx.shared["core/signal"].new()
	S.net.Message:Connect(function(topic, d)
		if topic == "line" then
			S.Line:Fire(d.text, d.labels)
		end
	end)
end
function S:Choose(i: number)
	S.net:Request("choice", { index = i })
end
return S
