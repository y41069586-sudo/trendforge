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
		-- Growing needs something young, until then the purchase waits.
		if item.ripen and not (S.pens and S.pens:Young(p)) then
			continue
		end
		repeat
			local spend = function(d: any): boolean
				if not S.credits.spend(d, item.key) then
					return false
				end
				-- In the same change, so a crash cannot take one without the other.
				if item.lucky > 0 then
					d.lucky = (d.lucky or 0) + item.lucky
				end
				return true
			end
			local paid = if item.coins > 0 then S.money:Grant(p, "Coins", item.coins, spend) else S.save:Update(p, spend)
			if paid and item.ripen and S.pens then
				S.pens:Ripen(p)
			end
		until not paid or item.ripen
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
	S.pens = ctx.systems["economy/collection"]
	local function part(effect: string)
		return function(p: Player): number
			return (S:Total(p) :: any)[effect]
		end
	end
	local launch, gym = ctx.systems["player/launch"], ctx.systems["player/training"]
	if launch then
		table.insert(launch.Lucks, part("luck"))
		table.insert(launch.Counts, part("throws"))
		table.insert(launch.Autos, function(p: Player): boolean
			return S:Total(p).auto > 0
		end)
	end
	if gym then
		table.insert(gym.Factors, part("power"))
	end
	if S.pens then
		S.pens.Growth = part("growth")
	end
	S.save.Ready:Connect(function(p: Player)
		apply(p)
		redeem(p)
	end)
	if S.pens then
		-- A purchase that waited for something young.
		S.pens.Placed:Connect(redeem)
	end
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
