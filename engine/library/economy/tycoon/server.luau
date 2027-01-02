--!strict
local S = {} :: any
local owners: { [Player]: BasePart } = {}
local taken: { [BasePart]: Player } = {}
local pads: { [BasePart]: { [string]: BasePart } } = {}
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/tycoon"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.zones = ctx.systems["world/triggers"]
	S.Dropped = ctx.shared["core/signal"].new()
	S.Claimed = ctx.shared["core/signal"].new()
	-- Somebody else writes the goal card in games with areas, rules or a story.
	S.leads = not (ctx.systems["world/areas"] or ctx.systems["core/rules"] or ctx.systems["story/objectives"])
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		local outlet = owners[p]
		if outlet then
			taken[outlet] = nil
			owners[p] = nil
		end
	end)
end
function S:Owner(outlet: BasePart): Player?
	return taken[outlet]
end
-- What the next step of an owner costs.
function S:Price(p: Player): number?
	local data = owners[p] and S.save:Get(p)
	if not data then
		return nil
	end
	local _, price = S.rules.quote(data, S.cfg)
	return price
end
-- Next step of a player and where it happens.
function S:Goal(p: Player): (string, string, Vector3?)
	local data = S.save:Get(p)
	if not data then
		return "", "", nil
	end
	local outlet = owners[p]
	local text, hint, pad = S.rules.goal(data, outlet ~= nil, S.money:Balance(p, "Coins") or 0, S.cfg)
	if outlet then
		return text, hint, pads[outlet][pad] and pads[outlet][pad].Position
	end
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local best: Vector3? = nil
	local reach = math.huge
	for free, set in pads do
		local at = set.claim.Position
		local distance = if root and root:IsA("BasePart") then (at - root.Position).Magnitude else at.Magnitude
		if not taken[free] and distance < reach then
			best, reach = at, distance
		end
	end
	return text, hint, best
end
local function show(p: Player)
	if S.leads and next(pads) and not p:GetAttribute("Led") then
		local text, hint, at = S:Goal(p)
		p:SetAttribute("Objective", text)
		p:SetAttribute("Hint", hint)
		p:SetAttribute("GoalAt", at)
	end
end
function S:Plot(claim: BasePart, up: BasePart, reset: BasePart, outlet: BasePart)
	pads[outlet] = { claim = claim, upgrade = up, rebirth = reset }
	S.zones:Prompt(claim, "Claim", function(p)
		if not owners[p] and not taken[outlet] and S.save:Get(p) then
			owners[p] = outlet
			taken[outlet] = p
			S.Claimed:Fire(p, outlet)
			show(p)
		end
	end, 8, 0)
	local function buy(p: Player, rebirth: boolean)
		if owners[p] ~= outlet then
			return
		end
		local data = S.save:Get(p)
		if not data then
			return
		end
		local _, price = S.rules.quote(data, S.cfg)
		S.money:Buy(p, "Coins", price, function(d)
			return S.rules.advance(d, S.cfg, rebirth)
		end)
		show(p)
	end
	S.zones:Prompt(up, "Upgrade", function(p)
		buy(p, false)
	end, 8, 0)
	S.zones:Prompt(reset, "Rebirth", function(p)
		buy(p, true)
	end, 8, 2)
end
function S:Start()
	task.spawn(function()
		while true do
			for _, p in game:GetService("Players"):GetPlayers() do
				show(p)
			end
			task.wait(1)
		end
	end)
	while true do
		task.wait(S.cfg.interval)
		for p, outlet in owners do
			local data = S.save:Get(p)
			if data then
				local n = S.rules.quote(data, S.cfg)
				if S.money:Earn(p, "Coins", n) then
					S.Dropped:Fire(p, outlet, n)
				end
			end
		end
	end
end
return S
