--!strict
local Players = game:GetService("Players")
local S = {} :: any
local walk: { [Humanoid]: number } = setmetatable({}, { __mode = "k" }) :: any

local function trail(root: BasePart, color: string?)
	local old = root:FindFirstChild("PerkTrail")
	if old then
		old:Destroy()
	end
	if not color then
		return
	end
	local line = Instance.new("Trail")
	line.Name = "PerkTrail"
	for i, y in { 1.2, -1.2 } do
		local point = Instance.new("Attachment")
		point.Position = Vector3.new(0, y, 0.4)
		point.Name = "PerkPoint"
		point.Parent = root
		if i == 1 then
			line.Attachment0 = point
		else
			line.Attachment1 = point
		end
	end
	line.Color = ColorSequence.new(Color3.fromHex(color))
	line.Transparency = NumberSequence.new(0.2, 1)
	line.Lifetime = 0.7
	line.LightEmission = 0.4
	line.Parent = root
end
function S:Total(p: Player): any
	local d = S.save:Get(p)
	return S.rules.total(S.cfg.upgrades, (d and d.upgrades) or {}, S.cfg.passes, function(key: string)
		return S.passes:Owns(p, key)
	end)
end
local function apply(p: Player)
	local total = S:Total(p)
	S.money:Boost(p, "perks", total.coins)
	if S.areas then
		S.areas:Room(p, total.bag)
	end
	local character = p.Character
	local h = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	p:SetAttribute("PerkSpeed", total.speed)
	-- Where walking itself is the progress, a bought speed counts per step there.
	if h and not S.stride and (total.speed > 1 or walk[h]) then
		walk[h] = walk[h] or h.WalkSpeed
		h.WalkSpeed = walk[h] * total.speed
	end
	if root and root:IsA("BasePart") then
		trail(root, total.trail)
	end
end
-- Pays every credit that is still open, also after a crash.
local function redeem(p: Player)
	for _, item in S.cfg.products do
		repeat
			local paid = S.money:Grant(p, "Coins", item.coins, function(d)
				return S.credits.spend(d, item.key)
			end)
		until not paid
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/perks"]
	S.credits = ctx.shared["monetization/products"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.areas = ctx.systems["world/areas"]
	S.passes = ctx.systems["monetization/passes"]
	S.stride = ctx.systems["player/stride"]
	S.save.Ready:Connect(function(p: Player)
		apply(p)
		redeem(p)
	end)
	S.passes.Granted:Connect(apply)
	ctx.systems["economy/shop"].Purchased:Connect(apply)
	ctx.systems["monetization/products"].Credited:Connect(redeem)
end
function S:Start()
	local function join(p: Player)
		p.CharacterAdded:Connect(function(character)
			character:WaitForChild("Humanoid")
			character:WaitForChild("HumanoidRootPart")
			apply(p)
		end)
		if p.Character then
			apply(p)
		end
	end
	Players.PlayerAdded:Connect(join)
	for _, p in Players:GetPlayers() do
		join(p)
	end
end
return S
