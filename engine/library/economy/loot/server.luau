--!strict
-- Chests, crates and what enemies leave behind.
local S = {} :: any
local tables: { [string]: any } = {}
local chests: { any } = {}
local dice = Random.new()
--- Rolls a table and gives what came out. Returns the prizes.
function S:Roll(p: Player, key: string, title: string?, pay: ((any) -> boolean)?): { any }?
	local tab = assert(tables[key], "There is no loot " .. key)
	local luck = if S.effects then S.effects:Factor(p, "luck") else 1
	local list, rare = {}, false
	local function draw(d: any): boolean
		if pay and not pay(d) then
			return false
		end
		d.missed = d.missed or {}
		local missed = d.missed[key] or 0
		for _ = 1, tab.rolls do
			local e, now = S.rules.roll(tab.entries, luck, dice:NextNumber(), missed, tab.sure)
			missed = now
			rare = rare or e.rare
			local n = e.amount
			if e.most > n then
				n = dice:NextInteger(math.floor(n), math.floor(e.most))
			end
			table.insert(list, { kind = e.kind, key = e.key, amount = n })
		end
		d.missed[key] = missed
		return true
	end
	if not S.prizes:Give(p, list, title or tab.name, draw) then
		return nil
	end
	S.Rolled:Fire(p, key, list, rare)
	return list
end
function S:Open(p: Player, i: number): boolean
	local chest = chests[i]
	local c = chest and chest.cfg
	local root = S.kit:Body(p)
	if not c or not root or (root.Position - chest.at).Magnitude > 16 then
		return false
	end
	local now = os.time()
	local function pay(d: any): boolean
		d.chests = d.chests or {}
		if c.every > 0 and now < (d.chests[c.key] or 0) then
			return false
		end
		if c.price > 0 then
			d.wallet = d.wallet or {}
			if (d.wallet.Coins or 0) < c.price then
				return false
			end
			d.wallet.Coins -= c.price
		end
		if c.item ~= "" and not S.bag.take(d, c.item) then
			return false
		end
		if c.every > 0 then
			d.chests[c.key] = now + c.every
		end
		return true
	end
	if not S:Roll(p, c.loot, c.name, pay) then
		return false
	end
	if c.price > 0 then
		S.money.Paid:Fire(p, "Coins", c.price)
	end
	S.net:Send("all", "chest", { chest = i, model = c.key })
	if c.every > 0 then
		S.net:Send(p, "chestwait", { chest = i, till = now + c.every, now = now })
	end
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["economy/loot"]
	S.bag = ctx.shared["player/inventory"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.effects = ctx.systems["core/effects"]
	S.zones = ctx.systems["world/triggers"]
	S.Rolled = ctx.shared["core/signal"].new()
	for _, tab in cfg.tables do
		tables[tab.key] = tab
		assert(#tab.entries > 0, `The loot {tab.key} is empty`)
	end
	S.net:Bind("chestopen", { chest = { kind = "integer", min = 1, max = math.max(1, #cfg.chests) } }, function(p: Player, d: any)
		return S:Open(p, d.chest)
	end, true)
	local targets = ctx.systems["core/targets"]
	if targets then
		targets.Fell:Connect(function(who: any, by: any)
			if who:IsA("Player") or not by or not by:IsA("Player") then
				return
			end
			for _, drop in cfg.drops do
				if (drop.from == "" or string.find(string.lower(who.Name), string.lower(drop.from), 1, true)) and dice:NextNumber() <= drop.chance then
					S:Roll(by, drop.loot, "")
				end
			end
		end)
	end
end
function S:Start()
	for i, c in S.cfg.chests do
		local tab = assert(tables[c.loot], "There is no loot " .. c.loot)
		local at = S.kit:Spot(c.spot)
		local model = S.kit:Make(c.model, at, c.scale, true)
		model.Name = "Chest" .. i
		chests[i] = { cfg = c, at = at.Position, tab = tab }
		local part = S.kit:Part("ChestMark" .. i, Vector3.new(3, 3, 3), at * CFrame.new(0, 2, 0), Color3.new(1, 1, 1))
		part.Transparency = 1
		S.zones:Prompt(part, c.prompt, function(p: Player)
			-- What may come out stands there before anybody pays for it.
			if c.price > 0 or c.item ~= "" then
				S.net:Send(p, "chestlook", { chest = i, luck = if S.effects then S.effects:Factor(p, "luck") else 1 })
			elseif not S:Open(p, i) then
				local d = S.save:Get(p)
				local till = d and d.chests and d.chests[c.key] or 0
				S.kit:Say(p, `{S.cfg.later} {S.clock(till - os.time())}`, "toast")
			end
		end, 10, 0)
	end
end
function S.clock(seconds: number): string
	local s = math.max(0, math.ceil(seconds))
	return if s >= 3600 then string.format("%d:%02d:%02d", s // 3600, s % 3600 // 60, s % 60) else string.format("%d:%02d", s // 60, s % 60)
end
return S
