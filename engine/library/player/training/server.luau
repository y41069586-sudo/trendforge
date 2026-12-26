--!strict
local S = {} :: any
local busy: { [Player]: number } = {}
local spots: { BasePart } = {}
function S:Power(p: Player): number
	local d = S.save:Get(p)
	return d and d.power or S.cfg.start
end
function S:Tier(p: Player): number
	local d = S.save:Get(p)
	return d and d.tier or 1
end
function S:Next(p: Player): any
	return S.cfg.tiers[S:Tier(p) + 1]
end
-- Where to train best, or where the next station stands.
function S:Spot(tier: number): Vector3?
	local part = spots[tier]
	return part and part.Position
end
-- What multiplies every gain: events and whatever other systems add here.
S.Factors = {}
function S:Factor(p: Player): number
	local all = S.boost or 1
	for _, factor in S.Factors do
		all *= factor(p)
	end
	return all
end
-- A factor on every repetition, for events.
function S:Boost(factor: number)
	S.boost = math.clamp(factor, 1, 10)
end
function S:Training(p: Player): boolean
	return busy[p] ~= nil
end
local function publish(p: Player)
	p:SetAttribute("Power", S:Power(p))
	p:SetAttribute("Tier", S:Tier(p))
end
function S:Show(p: Player)
	publish(p)
end
-- Strength from anywhere. False while the data of a player is not loaded.
function S:Add(p: Player, amount: number): boolean
	if S.save:Update(p, function(d)
		d.power = (d.power or S.cfg.start) + amount
		return true
	end) then
		publish(p)
		return true
	end
	return false
end
function S:End(p: Player)
	if busy[p] then
		busy[p] = nil
		S.motion:Stop(p)
	end
end
local function train(p: Player, part: BasePart, station: number)
	local ticket = (busy[p] or 0) + 1
	busy[p] = ticket
	S.motion:Play(p, S.cfg.motion)
	local gain = S.cfg.tiers[station].gain
	task.spawn(function()
		while true do
			task.wait(S.cfg.seconds)
			if busy[p] ~= ticket then
				return
			end
			if not S.zones:Near(p, part, 8) then
				S:End(p)
				return
			end
			local more = math.floor(gain * S:Factor(p))
			if S:Add(p, more) then
				S.Rep:Fire(p, more, S:Power(p))
			end
		end
	end)
end
local function station(part: BasePart, index: number)
	local tier = S.cfg.tiers[index]
	local board = part.Parent and part.Parent:FindFirstChild(part.Name .. "Sign")
	local label = board and board:FindFirstChildWhichIsA("TextLabel", true)
	if label and label:IsA("TextLabel") then
		label.Text = `{tier.name} +{S.short(tier.gain)}\n{if tier.price > 0 then S.short(tier.price) .. " Coins" else "Free"}`
	end
	S.zones:Prompt(part, if tier.price > 0 then `{tier.name}` else "Train", function(p: Player)
		local offer = S.rules.offer(S:Tier(p), index)
		if offer == "train" then
			train(p, part, index)
		elseif offer == "buy" then
			if S.money:Buy(p, "Coins", tier.price, function(d)
				if (d.tier or 1) ~= index - 1 then
					return false
				end
				d.tier = index
				return true
			end) then
				publish(p)
				S.Bought:Fire(p, tier)
				train(p, part, index)
			end
		else
			S.Locked:Fire(p, S.cfg.tiers[S:Tier(p) + 1])
		end
	end, 9, 0)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/training"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.motion = ctx.systems["player/motion"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	local signal = ctx.shared["core/signal"]
	S.Rep, S.Bought, S.Locked = signal.new(), signal.new(), signal.new()
	S.save.Ready:Connect(publish)
	game:GetService("ReplicatedStorage"):WaitForChild("Trendforge"):SetAttribute("PowerName", cfg.word)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		busy[p] = nil
	end)
	local map = workspace:WaitForChild("Map")
	for _, room in ctx.world.rooms do
		if room.area and room.area.role == "training" then
			for _, part in map:WaitForChild(room.id):GetChildren() do
				local i = tonumber(part.Name:match("^Station(%d+)$"))
				if i and cfg.tiers[i] and part:IsA("BasePart") then
					spots[i] = part
					station(part, i)
				end
			end
		end
	end
end
return S
