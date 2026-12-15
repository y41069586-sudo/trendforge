--!strict
local S = {} :: any
local latest: any
function S:Snapshot()
	return latest
end
function S:Init(_cfg: any, ctx: any)
	S.Changed = ctx.shared["core/signal"].new()
	local net = ctx.systems["core/net"]
	S.net = net
	net.Message:Connect(function(key, data)
		if key == "party" and (not latest or data.revision > latest.revision) then
			latest = data
			S.Changed:Fire(data)
		end
	end)
end
function S:Start()
	while not latest do
		self.net:Request("party", {})
		task.wait(2)
	end
end
return S
