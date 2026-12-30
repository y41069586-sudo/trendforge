--!strict
-- The server draws, keeps the book and dresses whoever wears something.
local Players = game:GetService("Players")
local PolicyService = game:GetService("PolicyService")
local S = {} :: any
local ready: { [Player]: number } = {}
local bonus: { [Player]: number } = {}
local allowed: { [Player]: boolean } = {}
local vary = Random.new()

local function mine(p: Player): any
	local d = S.save:Get(p)
	return d and d.rolls
end
local function lucky(p: Player, count: number): number
	local good = S.rules.until_(count, S.cfg.luckyEvery) == 0
	return S.luck * (bonus[p] or 1) * (if good then S.cfg.lucky else 1)
end
local looks: { [string]: { texture: string?, rate: number, speed: number, size: number, life: number, up: number, glow: number } } = {
	sparks = { texture = nil, rate = 14, speed = 2, size = 0.35, life = 0.8, up = 1, glow = 0.9 },
	stars = { texture = nil, rate = 26, speed = 5, size = 0.6, life = 1.2, up = 0, glow = 1 },
	flames = { texture = "rbxasset://textures/particles/fire_main.dds", rate = 34, speed = 5, size = 1.7, life = 0.7, up = 9, glow = 0.8 },
	smoke = { texture = "rbxasset://textures/particles/smoke_main.dds", rate = 12, speed = 2, size = 2.6, life = 1.4, up = 3, glow = 0.1 },
	ring = { texture = nil, rate = 40, speed = 0.4, size = 0.4, life = 0.6, up = 0, glow = 1 },
}
local function dress(p: Player)
	local character = p.Character
	local body = character and character:FindFirstChild("HumanoidRootPart")
	if not body or not body:IsA("BasePart") then
		return
	end
	local old = body:FindFirstChild("RollLook")
	if old then
		old:Destroy()
	end
	local d = mine(p)
	local kind = d and S.rules.find(S.list, d.wears)
	local look = kind and looks[kind.look]
	if not kind or not look then
		return
	end
	local color = Color3.fromHex(kind.color)
	-- Lower than the head, so nobody loses sight of the game behind it.
	local at = Instance.new("Attachment")
	at.Name = "RollLook"
	at.Position = Vector3.new(0, if kind.look == "ring" or kind.look == "flames" then -2.4 else -0.6, 0)
	local p1 = Instance.new("ParticleEmitter")
	if look.texture then
		p1.Texture = look.texture
	end
	p1.Color = ColorSequence.new(color, color:Lerp(Color3.new(1, 1, 1), 0.4))
	p1.LightEmission = look.glow
	p1.Rate = look.rate
	p1.Speed = NumberRange.new(look.speed * 0.5, look.speed)
	p1.Lifetime = NumberRange.new(look.life * 0.7, look.life)
	p1.SpreadAngle = if kind.look == "flames" then Vector2.new(25, 25) else Vector2.new(180, 180)
	p1.Acceleration = Vector3.new(0, look.up, 0)
	p1.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, look.size), NumberSequenceKeypoint.new(1, 0) })
	p1.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.25), NumberSequenceKeypoint.new(1, 1) })
	if kind.look == "ring" then
		p1.Shape = Enum.ParticleEmitterShape.Disc
		p1.ShapeInOut = Enum.ParticleEmitterShapeInOut.Outward
		p1.ShapeStyle = Enum.ParticleEmitterShapeStyle.Surface
	end
	p1.LockedToPart = kind.look == "ring"
	p1.Parent = at
	local light = Instance.new("PointLight")
	light.Color, light.Range, light.Brightness = color, 9, 0.8
	light.Shadows = false
	light.Parent = at
	at.Parent = body
end
local function publish(p: Player)
	local d = mine(p) or {}
	local kind = S.rules.find(S.list, d.wears)
	p:SetAttribute("RollName", kind and kind.name)
	p:SetAttribute("RollWears", kind and kind.key)
	p:SetAttribute("RollCount", d.count or 0)
	p:SetAttribute("RollLuck", lucky(p, d.count or 0))
	local keys = {}
	for key in d.found or {} do
		table.insert(keys, key)
	end
	table.sort(keys)
	p:SetAttribute("RollBook", table.concat(keys, ","))
	S.money:Boost(p, "rolls", if kind then kind.coins else 1)
	dress(p)
end
-- What an event of the whole server or a purchase adds.
function S:Luck(factor: number)
	if factor ~= S.luck then
		S.luck = factor
		for _, p in Players:GetPlayers() do
			publish(p)
		end
	end
end
function S:Bonus(p: Player, factor: number)
	bonus[p] = factor
	publish(p)
end
function S:Wear(p: Player, key: string): boolean
	local ok = S.save:Update(p, function(d)
		if not d.rolls or not d.rolls.found[key] then
			return false
		end
		d.rolls.wears = key
		return true
	end)
	if ok then
		publish(p)
	end
	return ok
end
-- Draws, or returns nil and why not.
function S:Roll(p: Player): (any, string?)
	local now = os.clock()
	if now < (ready[p] or 0) then
		return nil, "rest"
	end
	if S.cfg.price > 0 and allowed[p] == false then
		return nil, "place"
	end
	local kind: any = nil
	local first, best = false, false
	local function draw(d: any): boolean
		local r = d.rolls or { count = 0, found = {} }
		d.rolls = r
		kind = S.rules.draw(S.list, lucky(p, r.count), function()
			return vary:NextNumber()
		end)
		r.count += 1
		first = r.found[kind.key] == nil
		r.found[kind.key] = (r.found[kind.key] or 0) + 1
		local wears = S.rules.find(S.list, r.wears)
		-- Something rarer is put on at once. What somebody chose stays otherwise.
		if not wears or kind.odds > wears.odds then
			r.wears = kind.key
			best = true
		end
		return true
	end
	local ok = if S.cfg.price > 0 then S.money:Buy(p, "Coins", S.cfg.price, draw) else S.save:Update(p, draw)
	if not ok or not kind then
		return nil, "coins"
	end
	ready[p] = now + S.cfg.rest
	publish(p)
	S.net:Send(p, "rolled", { key = kind.key, first = first, best = best })
	S.Rolled:Fire(p, kind, first)
	if best then
		S.Best:Fire(p, kind)
	end
	if S.rewards then
		S.rewards:Count(p, "Finds", 1)
	end
	if kind.odds >= S.cfg.tell then
		S.net:Send("all", "rolltell", { name = p.DisplayName, what = kind.name, odds = kind.odds })
	end
	return kind, nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.luck = 1
	S.rules = ctx.shared["economy/rolls"]
	S.list = S.rules.order(cfg.kinds)
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.rewards = ctx.systems["economy/rewards"]
	S.net = ctx.systems["core/net"]
	local signal = ctx.shared["core/signal"]
	S.Rolled, S.Best = signal.new(), signal.new()
	local sells = ctx.systems["monetization/products"] ~= nil
	S.net:Bind("roll", {}, function(p: Player)
		local kind, why = S:Roll(p)
		if not kind then
			S.net:Send(p, "rollno", { why = why })
		end
		return kind ~= nil
	end)
	S.net:Bind("wear", { key = { kind = "string", max = 24 } }, function(p: Player, data: any)
		return S:Wear(p, data.key)
	end)
	S.save.Ready:Connect(function(p: Player)
		publish(p)
		if S.cfg.price > 0 and sells then
			-- Coins can be bought here, so a draw for coins counts as a paid one. No
			-- answer counts as no.
			local ok, info = pcall(function()
				return PolicyService:GetPolicyInfoForPlayerAsync(p)
			end)
			allowed[p] = ok and info.ArePaidRandomItemsRestricted == false
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		ready[p], bonus[p], allowed[p] = nil, nil, nil
	end)
end
function S:Start()
	local function watch(p: Player)
		p.CharacterAdded:Connect(function(character)
			character:WaitForChild("HumanoidRootPart", 10)
			dress(p)
		end)
	end
	Players.PlayerAdded:Connect(watch)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
end
return S
