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
			S.touch:Moved(p, prompt)
			callback(p)
			S.Used:Fire(p, part)
		end
	end)
	prompt.Parent = part
	-- The button sits on the thing, not on the mark somebody stands at.
	S.touch:Seat(prompt, part)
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
	S.Used = ctx.shared["core/signal"].new()
	S.Entered = ctx.shared["core/signal"].new()
	S.Exited = ctx.shared["core/signal"].new()
	S.rules = ctx.shared["world/triggers"]
	S.touch = ctx.systems["world/touch"]
	S.interval = cfg.interval
	if ctx.world then
		if cfg.stations then
			local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
			local map = workspace:WaitForChild("Map") :: any
			local advance = S.rules.stations(ctx.world.rooms)
			local labels: { [string]: string } = {
				care = "Restore medical supplies",
				repair = "Restart machinery",
				research = "Reconnect computers",
				travel = "Restore check-in",
				rest = "Reopen lounge",
			}
			local function update(id: string?): boolean
				local accepted, text, done = advance(id)
				root:SetAttribute("Objective", text)
				root:SetAttribute(
					"Hint",
					if done then "" else "Follow the roads to the yellow consoles inside the buildings."
				)
				root:SetAttribute("GoalAt", nil)
				for _, room in ctx.world.rooms do
					local prompt = room.activity and map[room.id].House_Station:FindFirstChildOfClass("ProximityPrompt")
					if prompt and prompt.Enabled and room.id ~= id then
						root:SetAttribute("GoalAt", map[room.id].House_Station.Position)
						break
					end
				end
				return accepted
			end
			for _, room in ctx.world.rooms do
				if room.activity then
					local id = room.id
					local plot = map[id]
					local station = plot.House_Station
					local prompt: ProximityPrompt
					prompt = S:Prompt(station, labels[room.activity], function()
						if update(id) then
							prompt.Enabled = false
							station.Color = Color3.fromRGB(57, 238, 141)
							plot.House_Light.Color = station.Color
						end
					end, 7, 0.6)
				end
			end
			update(nil)
		end
		local destinations = {}
		for _, room in ctx.world.rooms do
			destinations[room.id] = room.sign or room.id
		end
		local function connect(from: string, to: string)
			local map = workspace:WaitForChild("Map") :: any
			S:Prompt(map[from].LiftCall, "Lift: " .. destinations[to], function(p: Player)
				local char = p.Character
				local root = char and char:FindFirstChild("HumanoidRootPart")
				if char and root and root:IsA("BasePart") and not root.Anchored then
					char:PivotTo(map[to].Waypoint.CFrame)
				end
			end, 6, 0.6)
		end
		for _, link in ctx.world.links do
			if link.lift then
				connect(link.from, link.to)
				connect(link.to, link.from)
			end
		end
	end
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
