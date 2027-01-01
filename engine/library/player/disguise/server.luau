--!strict
-- Somebody looks like a thing or an animal. The body inside stays, unseen.
local Players = game:GetService("Players")
local S = {} :: any
local kinds: { [string]: any } = {}
local as: { [Player]: string } = {}
local rest: { [Player]: number } = {}
local function hide(character: Model, on: boolean)
	for _, one in character:GetDescendants() do
		if (one:IsA("BasePart") or one:IsA("Decal")) and not one:FindFirstAncestor("Disguise") and one.Name ~= "HumanoidRootPart" then
			if on and one:GetAttribute("Seen") == nil then
				one:SetAttribute("Seen", one.Transparency)
				one.Transparency = 1
			elseif not on and one:GetAttribute("Seen") ~= nil then
				one.Transparency = one:GetAttribute("Seen") :: number
				one:SetAttribute("Seen", nil)
			end
		end
	end
	local human = character:FindFirstChildOfClass("Humanoid")
	if human then
		human.NameDisplayDistance = if on then 0 else 100
		human.HealthDisplayDistance = if on then 0 else 100
	end
end
function S:As(p: Player): string?
	return as[p]
end
--- Turns somebody into something, nil makes them themselves again. Custom code may
--- use this without price, level and rest.
function S:Turn(p: Player, key: string?): boolean
	local character = p.Character
	local root = S.kit:Body(p)
	if key and (not root or not character) then
		return false
	end
	local kind = if key then kinds[key] else nil
	assert(not key or kind, `Nobody can turn into {key}`)
	if character then
		local old = character:FindFirstChild("Disguise")
		if old then
			old:Destroy()
		end
		hide(character, kind ~= nil)
	end
	as[p] = key
	p:SetAttribute("Disguise", key)
	S.effects:Bonus(p, "disguise", if kind then kind.stats else nil)
	if kind and character and root then
		local model = S.models:Make(kind.model, { scale = kind.scale, loose = true, plain = true })
		model.Name = "Disguise"
		local human = character:FindFirstChildOfClass("Humanoid") :: Humanoid
		local floor = human.HipHeight + root.Size.Y / 2
		model:PivotTo(root.CFrame * CFrame.new(0, -floor, 0) * CFrame.Angles(0, math.rad(kind.turn), 0))
		for _, part in model:GetDescendants() do
			if part:IsA("BasePart") then
				part.Anchored, part.CanCollide, part.CanTouch, part.Massless = false, false, false, true
			end
		end
		local weld = Instance.new("WeldConstraint")
		weld.Part0 = root
		weld.Part1 = model.PrimaryPart
		weld.Parent = model.PrimaryPart
		model.Parent = character
		if S.show then
			S.show:Show("burst", S.cfg.element, { at = root.Position, size = 4 })
		end
	end
	S.Turned:Fire(p, key)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/disguise"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.models = ctx.systems["world/models"]
	S.show = ctx.systems["fx/elements"]
	S.targets = ctx.systems["core/targets"]
	S.Turned = ctx.shared["core/signal"].new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	S.net:Bind("disguise", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		if d.key == "" then
			return as[p] ~= nil and S:Turn(p, nil)
		end
		local kind, have = kinds[d.key], S.save:Get(p)
		if not kind or not have or not S.Allowed(p) then
			return false
		end
		local why = S.rules.may(kind, have.shapes or {}, (p:GetAttribute("Level") :: number?) or 1, (rest[p] or 0) - os.clock())
		if why == "price" then
			if not S.money:Buy(p, "Coins", kind.price, function(draft: any): boolean
				draft.shapes = draft.shapes or {}
				draft.shapes[d.key] = true
				return true
			end) then
				return false
			end
			S.net:Send(p, "shapes", S.save:Get(p).shapes)
		elseif why then
			return false
		end
		rest[p] = os.clock() + cfg.rest
		return S:Turn(p, d.key)
	end, true)
	S.save.Ready:Connect(function(p: Player)
		S.net:Send(p, "shapes", S.save:Get(p).shapes or {})
	end)
	Players.PlayerRemoving:Connect(function(p)
		as[p], rest[p] = nil, nil
	end)
end
--- Replace it when only some may hide, like one team for a while.
function S.Allowed(_p: Player): boolean
	return true
end
function S:Start()
	local targets = S.targets
	if targets and S.cfg.reveal then
		targets.Hurted:Connect(function(who: any)
			if as[who] then
				S:Turn(who, nil)
			end
		end)
	end
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			if as[p] then
				as[p] = nil
				p:SetAttribute("Disguise", nil)
				S.effects:Bonus(p, "disguise", nil)
			end
		end)
	end)
end
return S
