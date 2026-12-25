--!strict
-- Keeps the heart of the refuge draining, sends storms and hands out supplies.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")
local S = {} :: any
local carrying: { [Player]: boolean } = {}
local kept: { [Player]: { [string]: any } } = {}
-- Who carried something this round. Idle visitors do not make it harder.
local runners: { [Player]: boolean } = {}
local seen: { [Player]: boolean } = {}
local fields = { "Objective", "Hint", "GoalAt" }
local supplies: { BasePart } = {}
local bright: Color3 = Color3.fromRGB(255, 214, 120)

local function body(p: Player): BasePart?
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local state = p:GetAttribute("PartyState")
	return if root and root:IsA("BasePart") and (not state or state == "alive") then root else nil
end
local function safe(at: Vector3): boolean
	local d = at - S.roof.Position
	return Vector3.new(d.X, 0, d.Z).Magnitude <= S.cover
end
-- Players take part when they are near the refuge or carry something.
local function taking(): { Player }
	local list: { Player } = {}
	for _, p in Players:GetPlayers() do
		local root = body(p)
		if carrying[p] or (root and (root.Position - S.heart.Position).Magnitude < S.reach) then
			table.insert(list, p)
		end
	end
	return list
end
local function load(p: Player, on: boolean)
	carrying[p] = if on then true else nil
	local character = p.Character
	local old = character and character:FindFirstChild("Supply")
	if old then
		old:Destroy()
	end
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not on or not root or not root:IsA("BasePart") then
		return
	end
	local part = Instance.new("Part")
	part.Name = "Supply"
	part.Size = Vector3.new(1.6, 1.6, 1.6)
	part.Color = S.tone
	part.Material = Enum.Material.Neon
	part.CanCollide = false
	part.Massless = true
	part.CFrame = root.CFrame * CFrame.new(0, 0.6, 1.4)
	local weld = Instance.new("WeldConstraint")
	weld.Part0, weld.Part1 = root, part
	weld.Parent = part
	part.Parent = character
end
local function strike(at: Vector3)
	local spot = Instance.new("Part")
	spot.Name = "Strike"
	spot.Shape = Enum.PartType.Cylinder
	spot.Size = Vector3.new(0.2, 12, 12)
	spot.CFrame = CFrame.new(at) * CFrame.Angles(0, 0, math.rad(90))
	spot.Color = Color3.fromRGB(255, 70, 60)
	spot.Material = Enum.Material.Neon
	spot.Transparency = 0.45
	spot.Anchored, spot.CanCollide = true, false
	spot.Parent = workspace
	Debris:AddItem(spot, S.cfg.warning + 0.5)
	task.delay(S.cfg.warning, function()
		spot.Transparency = 0.1
		spot.Color = Color3.fromRGB(255, 236, 200)
		if S.run.phase ~= "Playing" then
			return
		end
		for _, p in Players:GetPlayers() do
			local root = body(p)
			if root and not safe(root.Position) then
				local d = root.Position - at
				if Vector3.new(d.X, 0, d.Z).Magnitude <= 6.5 and math.abs(d.Y) < 12 then
					S.Struck:Fire(p)
					S.health:Damage(p, S.cfg.damage)
				end
			end
		end
	end)
end
local function storm()
	local list = taking()
	for i = 1, S.cfg.strikes do
		-- Every other spot leads a player, the rest fall anywhere around the refuge.
		local p = if i % 2 == 1 and #list > 0 then list[(i // 2) % #list + 1] else nil
		local root = p and body(p)
		local at: Vector3
		if root then
			at = root.Position + root.AssemblyLinearVelocity * 0.6
		else
			local a = math.random() * math.pi * 2
			local r = S.cover + 8 + math.random() * 30
			at = S.heart.Position + Vector3.new(math.cos(a) * r, 0, math.sin(a) * r)
		end
		at = Vector3.new(at.X, S.floor, at.Z)
		if not safe(at) then
			strike(at)
		end
	end
	S.Storm:Fire(list)
end
local function nearest(at: Vector3): Vector3?
	local best, reach = nil :: Vector3?, math.huge
	for _, part in supplies do
		local d = (part.Position - at).Magnitude
		if part.Transparency < 1 and d < reach then
			best, reach = part.Position, d
		end
	end
	return best
end
local function guide(list: { Player })
	local here: { [Player]: boolean } = {}
	for _, p in list do
		here[p] = true
	end
	for _, p in Players:GetPlayers() do
		local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			continue
		end
		if here[p] then
			p:SetAttribute("Busy", "round")
		elseif p:GetAttribute("Busy") == "round" then
			p:SetAttribute("Busy", nil)
		end
		if not here[p] and p:GetAttribute("Led") then
			continue
		end
		if here[p] or S.leads then
			if not seen[p] then
				seen[p], kept[p] = true, {}
				for _, name in fields do
					kept[p][name] = p:GetAttribute(name)
				end
			end
			local title, hint = S.rules.advice(S.run, carrying[p] == true, S.cfg)
			p:SetAttribute("Objective", title)
			p:SetAttribute("Hint", hint)
			p:SetAttribute("GoalAt", if carrying[p] then S.heart.Position else nearest(root.Position))
		elseif seen[p] then
			for _, name in fields do
				p:SetAttribute(name, kept[p][name])
			end
			seen[p], kept[p] = nil, nil
		end
	end
end
local function publish()
	local r = S.run
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Charge", if r.round > 0 then math.floor(r.charge) else nil)
	root:SetAttribute("ChargeName", S.cfg.heart)
	root:SetAttribute("RoundTimeLeft", math.ceil(math.max(0, r.left)))
	root:SetAttribute("RoundNumber", if r.round > 0 then r.round else nil)
	root:SetAttribute("RoundState", if r.phase == "Waiting" then "Intermission" else r.phase)
	S.heart.Color = Color3.fromRGB(70, 66, 74):Lerp(bright, r.charge / 100)
end

function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["core/survive"]
	S.zones = ctx.systems["world/triggers"]
	S.health = ctx.systems["player/health"]
	S.money = ctx.systems["economy/currency"]
	S.rooms = if ctx.world then ctx.world.rooms else {}
	S.leads = not (ctx.systems["world/areas"] or ctx.systems["core/rules"] or ctx.systems["story/objectives"])
	S.Fed = ctx.shared["core/signal"].new()
	S.Took = ctx.shared["core/signal"].new()
	S.Struck = ctx.shared["core/signal"].new()
	S.Storm = ctx.shared["core/signal"].new()
	S.Ended = ctx.shared["core/signal"].new()
	S.run = S.rules.new()
	Players.PlayerRemoving:Connect(function(p)
		carrying[p], kept[p], seen[p], runners[p] = nil, nil, nil, nil
	end)
	S.health.Downed:Connect(function(p)
		load(p, false)
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	S.reach = 60
	for _, room in S.rooms do
		if not room.area then
			continue
		end
		local m = map:WaitForChild(room.id)
		if room.area.role == "refuge" then
			S.heart = m:WaitForChild("Heart")
			S.roof = m:WaitForChild("Shelter") :: BasePart
			S.cover = math.max(S.roof.Size.X, S.roof.Size.Y, S.roof.Size.Z) / 2
			S.floor = (m:WaitForChild("Floor") :: BasePart).Position.Y + 1
			bright = S.heart.Color
		elseif room.area.role == "supply" then
			for _, part in m:GetChildren() do
				if part:IsA("BasePart") and part.Name:match("^Cell%d+$") then
					table.insert(supplies, part)
				end
			end
		end
	end
	assert(S.heart and #supplies > 0, "Survival needs areas with the roles refuge and supply")
	S.tone = supplies[1].Color
	for _, part in supplies do
		S.reach = math.max(S.reach, (part.Position - S.heart.Position).Magnitude + 30)
		local prompt
		prompt = S.zones:Prompt(part, "Take " .. S.cfg.fuel, function(p: Player)
			if carrying[p] or not body(p) then
				return
			end
			load(p, true)
			runners[p] = true
			S.Took:Fire(p)
			prompt.Enabled = false
			part.Transparency = 1
			task.delay(8, function()
				prompt.Enabled = true
				part.Transparency = 0
			end)
		end, 9, 0.2)
	end
	S.zones:Prompt(S.heart, "Feed the " .. S.cfg.heart, function(p: Player)
		if carrying[p] and S.rules.feed(S.run, S.cfg) then
			load(p, false)
			S.Fed:Fire(p, S.cfg.supply)
			publish()
		end
	end, 11, 0)
	while true do
		task.wait(0.25)
		local list = taking()
		local busy = 0
		for _, p in list do
			busy += if runners[p] then 1 else 0
		end
		local phase, stormy = S.rules.step(S.run, 0.25, math.max(busy, math.min(1, #list)), S.cfg)
		if stormy then
			storm()
		end
		if phase == "Won" or phase == "Lost" then
			for _, p in list do
				if phase == "Won" then
					p:SetAttribute("Nights", ((p:GetAttribute("Nights") :: number?) or 0) + 1)
					if S.money and S.cfg.prize > 0 then
						S.money:Earn(p, "Coins", S.cfg.prize)
					end
				end
			end
			table.clear(runners)
			S.Ended:Fire(phase == "Won", list)
		end
		publish()
		guide(list)
	end
end
return S
