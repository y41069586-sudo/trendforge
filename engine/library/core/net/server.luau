--!strict
local Players = game:GetService("Players")
local Bus = {}
local bindings: { [string]: any } = {}
local states: { [Player]: any } = {}
local remote: RemoteEvent

function Bus:Bind(topic: string, schema: any, handle: (Player, any) -> boolean, watching: boolean?)
	assert(#topic <= 64 and not bindings[topic], "Invalid or duplicate topic")
	bindings[topic] = { schema = schema, handle = handle, watching = watching }
end

function Bus:Send(target: Player | "all", topic: string, data: any)
	if target == "all" then
		remote:FireAllClients(topic, data)
	elseif target.Parent == Players then
		remote:FireClient(target, topic, data)
	end
end

function Bus:Init(cfg: any, ctx: any)
	local rules = ctx.shared["core/net"]
	remote = Instance.new("RemoteEvent")
	remote.Name = "RisebrickBus"
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
	end)
	remote.OnServerEvent:Connect(function(p, serial, topic, data, ...)
		if p.Parent ~= Players then
			return
		end
		local state = states[p] or {}
		states[p] = state
		if not rules.accept(state, cfg, os.clock(), serial) then
			return
		end
		local binding = type(topic) == "string" and #topic <= 64 and bindings[topic]
		local accepted = false
		if
			binding
			and rules.allowed(p:GetAttribute("PartyState"), topic, binding.watching)
			and select("#", ...) == 0
			and rules.valid(binding.schema, data)
		then
			local ok, result = pcall(binding.handle, p, data)
			if not ok then
				warn(`[core/net] handler failed: {topic}: {result}`)
			end
			accepted = ok and result == true
		end
		if states[p] == state then
			remote:FireClient(p, serial, accepted)
		end
	end)
	remote.Parent = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
end

return Bus
