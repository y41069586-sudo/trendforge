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

local function send(topic: string, data: any, done: ((any) -> ())?): number
	serial += 1
	local mine = serial
	-- Known before it is sent, so no answer can come too early.
	waiting[mine] = done :: any
	remote:FireServer(mine, topic, data)
	return mine
end
function Bus:Request(topic: string, data: any): number
	return send(topic, data)
end

-- A request with its own answer, for buttons that show the result.
function Bus:Ask(topic: string, data: any, done: (any) -> ())
	send(topic, data, done)
end

return Bus
