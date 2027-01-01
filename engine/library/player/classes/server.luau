--!strict
local Players = game:GetService("Players")
local S = {} :: any
local classes: { [string]: any } = {}
-- The class of the next body, and the one that is played now.
local chosen: { [Player]: string } = {}
local has = { blade = "combat/melee", gun = "combat/guns", power = "combat/powers" } :: { [string]: string }
local function used(key: string, except: Player): number
	local n = 0
	for p, one in chosen do
		n += if one == key and p ~= except then 1 else 0
	end
	return n
end
local function tell(p: Player)
	local d = S.save:Get(p)
	local counts = {}
	for key in classes do
		counts[key] = used(key, p)
	end
	S.net:Send(p, "classes", { own = d and d.classes or {}, on = chosen[p] or "", now = p:GetAttribute("Class") or "", level = p:GetAttribute("Level") or 1, used = counts })
end
function S:Of(p: Player): string?
	return p:GetAttribute("Class") :: string?
end
-- Gives a body what its class has and takes what the one before had.
local function apply(p: Player)
	local class = classes[chosen[p] or ""]
	local before = classes[(p:GetAttribute("Class") :: string?) or ""]
	for _, give in if before then before.gives else {} do
		local system = S.systems[has[give.kind] or ""]
		if system then
			system:Take(p, give.key)
		end
	end
	p:SetAttribute("Class", if class then class.key else nil)
	S.effects:Bonus(p, "class", if class then class.stats else nil)
	if class then
		if #class.gives > 0 then
			S.prizes:Give(p, class.gives, false)
		end
		if class.outfit ~= "" and S.outfit then
			S.outfit:Wear(p, class.outfit)
		end
		if S.labels and S.cfg.title then
			S.labels:Title(p, "class", class.name, class.color, 4)
		end
	end
	S.Played:Fire(p, if class then class.key else nil)
end
--- Takes a class. In the lobby or before a fight at once, otherwise with the next body.
function S:Pick(p: Player, key: string, force: boolean?): boolean
	local class, d = classes[key], S.save:Get(p)
	if not class or (not d and not force) then
		return false
	end
	if not force and (S.rules.open(class, d.classes or {}, (p:GetAttribute("Level") :: number?) or 1) or not S.rules.room(class, used(key, p))) then
		return false
	end
	chosen[p] = key
	if d then
		S.save:Update(p, function(draft: any): boolean
			draft.class = key
			return true
		end)
	end
	if S.cfg.change == "now" or force or not S:Of(p) then
		apply(p)
	end
	tell(p)
	return true
end
function S:Buy(p: Player, key: string): boolean
	local class = classes[key]
	if not class or class.price <= 0 or ((p:GetAttribute("Level") :: number?) or 1) < class.level then
		return false
	end
	local ok = S.money:Buy(p, "Coins", class.price, function(d: any): boolean
		d.classes = d.classes or {}
		if d.classes[key] then
			return false
		end
		d.classes[key] = true
		return true
	end)
	if ok then
		S:Pick(p, key)
	end
	return ok
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["player/classes"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.effects = ctx.systems["core/effects"]
	S.prizes = ctx.systems["economy/prizes"]
	S.labels = ctx.systems["ui/labels"]
	S.outfit = ctx.systems["player/outfit"]
	S.Played = ctx.shared["core/signal"].new()
	for _, class in cfg.classes do
		classes[class.key] = class
	end
	local key = { kind = "string", max = 24 }
	S.net:Bind("classpick", { key = key }, function(p: Player, d: any)
		return S:Pick(p, d.key)
	end, true)
	S.net:Bind("classbuy", { key = key }, function(p: Player, d: any)
		return S:Buy(p, d.key)
	end, true)
	S.net:Bind("classlook", {}, function(p: Player)
		tell(p)
		return true
	end, true)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		local last = d and d.class
		if not (last and S:Pick(p, last)) and cfg.first ~= "" then
			S:Pick(p, cfg.first)
		end
		if not chosen[p] then
			S.net:Send(p, "classask", {})
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		chosen[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			task.wait(0.15)
			apply(p)
		end)
	end)
end
return S
