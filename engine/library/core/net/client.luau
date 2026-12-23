--!strict
local Bus = {} :: any
local serial = 0
local remote: RemoteEvent
local waiting: { [number]: (any) -> () } = {}

function Bus:Init(_cfg: any, ctx: any)
	Bus.Answer = ctx.shared["core/signal"].new()
	Bus.Message = ctx.shared["core/signal"].new()
	remote = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):WaitForChild("RisebrickBus") :: RemoteEvent
	remote.OnClientEvent:Connect(function(key, data)
		if type(key) == "number" then
			local done = waiting[key]
			waiting[key] = nil
			if done then
				done(data)
			end
			Bus.Answer:Fire(key, data)
		else
			Bus.Message:Fire(key, data)
		end
	end)
end

function Bus:Request(topic: string, data: any): number
	serial += 1
	remote:FireServer(serial, topic, data)
	return serial
end

-- A request with its own answer, for buttons that show the result.
function Bus:Ask(topic: string, data: any, done: (any) -> ())
	waiting[Bus:Request(topic, data)] = done
end

return Bus
