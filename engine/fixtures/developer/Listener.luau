--!strict
-- Something blind that feels steps through connected metal. Rubber and gaps carry
-- nothing, whoever stands still is not there.
local Players = game:GetService("Players")
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["custom/Plates"]
	S.root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	S.last = {} :: { [Player]: Vector3 }
	S.plates = {
		{ name = "P1", x = 0, z = 0, wide = 12, metal = true },
		{ name = "P2", x = 12, z = 0, wide = 12, metal = true },
		{ name = "P3", x = 24, z = 0, wide = 12, metal = true },
		{ name = "P4", x = 36, z = 0, wide = 12, metal = true },
		{ name = "Mat", x = 0, z = 12, wide = 12, metal = false },
		{ name = "Island", x = 0, z = 40, wide = 12, metal = true },
	}
	local folder = Instance.new("Folder")
	folder.Name = "Works"
	folder.Parent = workspace
	for _, p in S.plates do
		local part = Instance.new("Part")
		part.Name = p.name
		part.Anchored = true
		part.Size = Vector3.new(p.wide, 1, p.wide)
		part.Position = Vector3.new(p.x, 0, p.z)
		part.Material = if p.metal then Enum.Material.DiamondPlate else Enum.Material.Rubber
		part.Color = if p.metal then Color3.fromRGB(94, 104, 112) else Color3.fromRGB(38, 34, 32)
		part.Parent = folder
	end
	local body = Instance.new("Part")
	body.Name = "Listener"
	body.Anchored = true
	body.CanCollide = false
	body.Size = Vector3.new(4, 6, 4)
	body.Color = Color3.fromRGB(20, 18, 24)
	body.Position = Vector3.new(36, 4, 0)
	body:SetAttribute("Mood", "asleep")
	body.Parent = folder
	S.body = body
	Players.PlayerRemoving:Connect(function(p)
		S.last[p] = nil
		if S.prey == p then
			S.prey = nil
		end
	end)
end
-- The strongest tremor of this moment, and who made it.
function S:Feel(): (Player?, any, number)
	local who: Player? = nil
	local where: any = nil
	local most = 0
	local home = S.rules.under(S.plates, S.body.Position.X, S.body.Position.Z)
	for _, p in Players:GetPlayers() do
		local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			local before = S.last[p]
			S.last[p] = root.Position
			local plate = S.rules.under(S.plates, root.Position.X, root.Position.Z)
			local moved = before ~= nil and (before - root.Position).Magnitude > 0.5
			local hops = if plate and home then S.rules.reach(S.plates, plate)[home.name] else nil
			local strength = if moved and hops then math.max(0, 1 - hops * S.cfg.fades) else 0
			p:SetAttribute("Tremor", strength)
			if strength > most then
				who = p
				where = plate
				most = strength
			end
		end
	end
	return who, where, most
end
function S:Start()
	task.spawn(function()
		while true do
			task.wait(0.2)
			local who, where, strength = S:Feel()
			if who and strength > 0 then
				S.prey = who
				S.goal = where
				S.quiet = 0
				S.body:SetAttribute("Heard", where.name)
			else
				S.quiet = (S.quiet or 0) + 0.2
			end
			if S.goal and S.quiet < S.cfg.forgets then
				S.body:SetAttribute("Mood", if S.quiet < 1 then "hunting" else "listening")
				local to = Vector3.new(S.goal.x, 4, S.goal.z)
				local way = to - S.body.Position
				if way.Magnitude > 0.5 then
					S.body.Position += way.Unit * math.min(way.Magnitude, S.cfg.speed * 0.2)
				end
			elseif S.goal then
				S.goal = nil
				S.body:SetAttribute("Mood", "asleep")
				S.body:SetAttribute("Heard", nil)
			end
		end
	end)
end
return S
