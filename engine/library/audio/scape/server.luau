--!strict
-- Tells the devices what happened where: doors, signals of other systems, and in
-- which place everybody is.
local Players = game:GetService("Players")
local S = {} :: any

local function tell(row: any, at: Vector3?)
	S.net:Send("all", "scape", { key = row.key, loud = row.loud, at = at, reach = row.reach })
end
function S:Init(cfg: any, ctx: any)
	S.cfg, S.ctx = cfg, ctx
	S.rules = ctx.shared["audio/scape"]
	S.net = ctx.systems["core/net"]
	S.house = ctx.systems["world/building"]
end
function S:Start()
	S.house.Moved:Connect(function(_, open, at, kind)
		local row = S.rules.door(S.cfg.doors, kind, open)
		if row then
			tell(row, at)
		end
	end)
	for _, row in S.cfg.signals do
		local system = S.ctx.systems[row.system]
		local signal = system and system[row.signal]
		assert(signal and signal.Connect, `{row.system} has no signal {row.signal} for the sound {row.key}`)
		signal:Connect(function(...)
			tell(row, S.rules.where({ ... }))
		end)
	end
	for _, row in S.cfg.things do
		local at = S.house:Spot(row.spot)
		assert(at, `The sound {row.key} has no place {row.spot}`)
		local part = Instance.new("Part")
		part.Name = "Hum_" .. row.spot
		part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
		part.Transparency, part.Size, part.CFrame = 1, Vector3.one, at
		part:SetAttribute("Key", row.key)
		part:SetAttribute("Loud", row.loud)
		part:SetAttribute("Reach", row.reach)
		part.Parent = workspace
	end
	task.spawn(function()
		while true do
			task.wait(0.5)
			for _, p in Players:GetPlayers() do
				local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
				if root and root:IsA("BasePart") then
					local house = S.house:At(root.Position)
					p:SetAttribute("Place", if house then house.id else "")
				end
			end
		end
	end)
end
return S
