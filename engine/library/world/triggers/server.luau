--!strict
local Players = game:GetService("Players")
local S = {} :: any
local zones: { [string]: any } = {}
local function position(p: Player): Vector3?
	local status = p:GetAttribute("PartyState")
	if status and status ~= "alive" then
		return nil
	end
	local char = p.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	local h = char and char:FindFirstChildOfClass("Humanoid")
	return if root and root:IsA("BasePart") and h and h.Health > 0 then root.Position else nil
end
function S:Near(p: Player, part: BasePart, r: number): boolean
	local pos = position(p)
	return pos ~= nil and part.Parent ~= nil and (pos - part.Position).Magnitude <= r
end
function S:Prompt(part: BasePart, label: string, callback: (Player) -> (), range: number, hold: number)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = label
	prompt.MaxActivationDistance = range
	prompt.HoldDuration = hold
	prompt.Triggered:Connect(function(p)
		if prompt.Enabled and S:Near(p, part, range) then
			callback(p)
		end
	end)
	prompt.Parent = part
	return prompt
end
function S:Watch(id: string, part: BasePart, mode: string)
	assert(not zones[id] and table.find({ "once", "player", "repeat" }, mode), "bad zone")
	zones[id] = { part = part, mode = mode }
end
function S:Unwatch(id: string)
	zones[id] = nil
end
function S:Init(cfg: any, ctx: any)
	S.Entered = ctx.shared["core/signal"].new()
	S.Exited = ctx.shared["core/signal"].new()
	S.rules = ctx.shared["world/triggers"]
	S.interval = cfg.interval
	Players.PlayerRemoving:Connect(function(p)
		for id, z in zones do
			if z[p] == "in" then
				S.Exited:Fire(id, p)
			end
			z[p] = nil
		end
	end)
end
function S:Start()
	while true do
		task.wait(S.interval)
		for _, p in Players:GetPlayers() do
			local pos = position(p)
			for id, z in zones do
				local d = pos and pos - z.part.Position
				local action = S.rules.step(z, p, d ~= nil and S.rules.inside(d.X, d.Y, d.Z, z.part.Size))
				if action == "enter" then
					S.Entered:Fire(id, p)
				elseif action == "exit" then
					S.Exited:Fire(id, p)
				end
			end
		end
	end
end
return S
