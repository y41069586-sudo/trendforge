--!strict
local Players = game:GetService("Players")
local S = {} :: any
local down: { [Player]: any } = {}
local points: { [Player]: CFrame } = {}
local function clear(p: Player)
	local d = down[p]
	if d then
		down[p] = nil
		d.prompt:Destroy()
		d.root.Anchored = false
	end
end
function S:Checkpoint(p: Player, pose: CFrame)
	points[p] = pose
end
function S:Alive(p: Player): boolean
	local h = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
	return h ~= nil and h.Health > 0 and not down[p] and S.party:Snapshot().members[tostring(p.UserId)] == "alive"
end
function S:Revive(p: Player): boolean
	local d = down[p]
	if not d or d.redeeming or d.h.Health <= 0 then
		return false
	end
	clear(p)
	d.h.Health = d.h.MaxHealth * S.cfg.fraction
	S.party:Set(p, "alive")
	return true
end
-- Serialize a paid redemption against the helper and timeout paths. Never debit while alive.
function S:Redeem(p: Player, spend: () -> boolean): boolean
	local d = down[p]
	if not d or d.redeeming or d.h.Health <= 0 then
		return false
	end
	d.redeeming = true
	local ok, paid = pcall(spend)
	d.redeeming = false
	if not ok or not paid or down[p] ~= d then
		return false
	end
	return S:Revive(p)
end
function S:Damage(p: Player, amount: number)
	if not S:Alive(p) then
		return
	end
	local char = p.Character
	local h = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not h or not root or not root:IsA("BasePart") then
		return
	end
	local hp, fallen = S.rules.hit(h.Health, amount)
	h.Health = hp
	if not fallen then
		return
	end
	if S.hiding then
		S.hiding:Expose(p)
	end
	root.Anchored = true
	local d: any = { root = root, h = h }
	down[p] = d
	d.prompt = S.zones:Prompt(root, "Revive", function(helper)
		if S.rules.canHelp(tostring(helper.UserId), tostring(p.UserId), S.party:Snapshot().members) then
			S:Revive(p)
		end
	end, 8, 2)
	S.party:Set(p, "down")
	S.Downed:Fire(p)
	task.delay(S.cfg.timeout, function()
		while down[p] == d and d.redeeming do
			task.wait(0.1)
		end
		if down[p] == d then
			if points[p] then
				root.CFrame = points[p]
			end
			S:Revive(p)
		end
	end)
end
function S:Init(cfg: any, ctx: any)
	S.Downed = ctx.shared["core/signal"].new()
	S.party = ctx.systems["core/party"]
	S.hiding = ctx.systems["world/hiding"]
	S.zones = ctx.systems["world/triggers"]
	S.rules = ctx.shared["player/health"]
	S.cfg = cfg
end
function S:Start()
	local function join(p: Player)
		local function onCharacter(c: Model)
			local h = c:WaitForChild("Humanoid", 10)
			if not h or not h:IsA("Humanoid") or c ~= p.Character then
				return
			end
			if points[p] then
				c:PivotTo(points[p])
			end
			S.party:Set(p, "alive")
			h.Died:Connect(function()
				if c == p.Character then
					clear(p)
					S.party:Set(p, "spectating")
				end
			end)
		end
		p.CharacterRemoving:Connect(function()
			clear(p)
		end)
		p.CharacterAdded:Connect(onCharacter)
		if p.Character then
			task.spawn(onCharacter, p.Character)
		end
	end
	Players.PlayerAdded:Connect(join)
	Players.PlayerRemoving:Connect(function(p)
		clear(p)
		points[p] = nil
	end)
	for _, p in Players:GetPlayers() do
		join(p)
	end
end
return S
