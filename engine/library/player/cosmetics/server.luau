--!strict
-- Looks without any advantage: trails, auras, titles and things on the body.
local S = {} :: any
local items: { [string]: any } = {}
local on = { hat = "head", back = "back", body = "body", hand = "left" } :: { [string]: string }
local function state(p: Player, d: any): any
	local passes, stats = {}, {}
	for _, item in S.cfg.items do
		if item.pass ~= "" and S.passes then
			passes[item.pass] = S.passes:Owns(p, item.pass)
		end
		if item.stat ~= "" then
			stats[item.stat] = S.rewards:Value(p, item.stat)
		end
	end
	local looks = d.looks or { own = {}, on = {} }
	return { own = looks.own, on = looks.on, passes = passes, stats = stats, level = (p:GetAttribute("Level") :: number?) or 1, coins = d.wallet and d.wallet.Coins or 0 }
end
local function line(root: BasePart, item: any?)
	for _, old in root:GetChildren() do
		if old.Name == "LookTrail" or old.Name == "LookPoint" then
			old:Destroy()
		end
	end
	if not item then
		return
	end
	local trail = Instance.new("Trail")
	trail.Name = "LookTrail"
	for i, y in { 0.9, -0.9 } do
		local point = Instance.new("Attachment")
		point.Name = "LookPoint"
		point.Position = Vector3.new(0, y, 0.5)
		point.Parent = root
		if i == 1 then
			trail.Attachment0 = point
		else
			trail.Attachment1 = point
		end
	end
	trail.Color = ColorSequence.new(Color3.fromHex(item.color), Color3.fromHex(item.color2))
	trail.Transparency = NumberSequence.new(0.1, 1)
	trail.Lifetime = 0.9
	trail.LightEmission = 0.3
	trail.FaceCamera = true
	trail.Parent = root
end
local function dress(p: Player)
	local d = S.save:Get(p)
	if not d then
		return
	end
	local s = state(p, d)
	local character = p.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local function worn(kind: string): any
		local key = s.on[kind]
		return if key then items[key] else nil
	end
	if character and root and root:IsA("BasePart") then
		line(root, worn("trail"))
		local aura = worn("aura")
		if aura or character:GetAttribute("LookAura") then
			character:SetAttribute("LookAura", if aura then aura.element else nil)
			S.show:Aura(character, if aura then aura.element else nil)
		end
		for kind, limb in on do
			local item = worn(kind)
			S.kit:Wear(p, "Look" .. kind, if item then item.model else nil, limb, if kind == "hat" then CFrame.new(0, 0.6, 0) else nil)
		end
	end
	local title = worn("title")
	S.labels:Title(p, "look", if title then title.name else nil, if title then title.color else nil, 2)
	S.net:Send(p, "looks", s)
end
function S:Owns(p: Player, key: string): boolean
	local d = S.save:Get(p)
	return d ~= nil and d.looks ~= nil and d.looks.own[key] == true
end
--- Gives a look, for finds, seasons and events. False when it was there already.
function S:Give(p: Player, key: string): boolean
	local item = assert(items[key], "There is no look " .. key)
	local ok = S.save:Update(p, function(d: any): boolean
		d.looks = d.looks or { own = {}, on = {} }
		if d.looks.own[key] then
			return false
		end
		d.looks.own[key] = true
		if not d.looks.on[item.kind] then
			d.looks.on[item.kind] = key
		end
		return true
	end)
	if ok then
		dress(p)
		S.Got:Fire(p, key)
	end
	return ok
end
function S:Take(p: Player, key: string): boolean
	local item, d = items[key], S.save:Get(p)
	if not item or not d or S.rules.why(item, state(p, d)) then
		return false
	end
	local function own(draft: any): boolean
		draft.looks = draft.looks or { own = {}, on = {} }
		if draft.looks.own[key] then
			return false
		end
		draft.looks.own[key] = true
		draft.looks.on[item.kind] = key
		return true
	end
	local ok = if item.price > 0 then S.money:Buy(p, "Coins", item.price, own) else S.save:Update(p, own)
	if ok then
		dress(p)
		S.Got:Fire(p, key)
	end
	return ok
end
function S:Wear(p: Player, key: string): boolean
	local item = items[key]
	local ok = item ~= nil and S.save:Update(p, function(d: any): boolean
		if not d.looks or not d.looks.own[key] then
			return false
		end
		d.looks.on[item.kind] = if d.looks.on[item.kind] == key then nil else key
		return true
	end)
	if ok then
		dress(p)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/cosmetics"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.rewards = ctx.systems["economy/rewards"]
	S.passes = ctx.systems["monetization/passes"]
	S.show = ctx.systems["fx/elements"]
	S.labels = ctx.systems["ui/labels"]
	S.Got = ctx.shared["core/signal"].new()
	for _, item in cfg.items do
		items[item.key] = item
		if item.stat ~= "" then
			S.rewards:Track(item.stat)
		end
	end
	ctx.systems["economy/prizes"]:Kind("cosmetic", function(p: Player, key: string, _n: number): boolean
		return S:Give(p, key)
	end)
	local key = { kind = "string", max = 24 }
	S.net:Bind("looktake", { key = key }, function(p: Player, d: any)
		return S:Take(p, d.key)
	end, true)
	S.net:Bind("lookon", { key = key }, function(p: Player, d: any)
		return S:Wear(p, d.key)
	end, true)
	S.net:Bind("looks", {}, function(p: Player)
		dress(p)
		return true
	end, true)
	S.save.Ready:Connect(dress)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			task.wait(0.3)
			dress(p)
		end)
	end)
end
return S
