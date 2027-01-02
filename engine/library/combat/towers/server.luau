--!strict
local Players = game:GetService("Players")
local S = {} :: any
local kinds: { [string]: any } = {}
local pads: { any } = {}
local function count(p: Player): number
	local n = 0
	for _, pad in pads do
		n += if pad.owner == p then 1 else 0
	end
	return n
end
local function label(pad: any)
	if S.labels then
		local k = pad.kind
		S.labels:Set(pad.part, if k then { title = k.name, about = `{pad.owner.DisplayName}, {S.cfg.level} {pad.level}`, height = 7 * k.scale } else nil)
	end
end
local function clear(pad: any)
	if pad.model then
		pad.model:Destroy()
	end
	pad.model, pad.kind, pad.owner, pad.level, pad.ready = nil, nil, nil, 0, 0
	pad.part.Transparency = 0.3
	label(pad)
end
local function near(p: Player, pad: any): boolean
	local root = S.kit:Body(p)
	return root ~= nil and ((root.Position - pad.part.Position) * Vector3.new(1, 0, 1)).Magnitude <= 20
end
local function open(p: Player, i: number)
	local pad = pads[i]
	S.net:Send(p, "pad", { pad = i, kind = if pad.kind then pad.kind.key else "", level = pad.level, mine = pad.owner == p, full = count(p) >= S.cfg.most })
end
function S:Build(p: Player, i: number, key: string): boolean
	local pad, k = pads[i], kinds[key]
	if not pad or not k or pad.kind or not near(p, pad) or count(p) >= S.cfg.most then
		return false
	end
	if k.price > 0 and not S.money:Buy(p, "Coins", k.price, function()
		return true
	end) then
		return false
	end
	pad.kind, pad.owner, pad.level, pad.ready = k, p, 1, os.clock() + 0.5
	pad.model = S.kit:Make(k.model, CFrame.new(pad.part.Position + Vector3.new(0, 0.2, 0)), k.scale, true)
	pad.part.Transparency = 1
	label(pad)
	S.Built:Fire(p, key, i)
	return true
end
function S:Upgrade(p: Player, i: number): boolean
	local pad = pads[i]
	local up = pad and pad.kind and pad.owner == p and near(p, pad) and pad.kind.upgrades[pad.level]
	if not up or not S.money:Buy(p, "Coins", up.price, function()
		return true
	end) then
		return false
	end
	pad.level += 1
	pad.model:ScaleTo(1 + (pad.level - 1) * 0.12)
	label(pad)
	S.Upgraded:Fire(p, pad.kind.key, pad.level)
	return true
end
function S:Sell(p: Player, i: number): boolean
	local pad = pads[i]
	if not pad or not pad.kind or pad.owner ~= p or not near(p, pad) then
		return false
	end
	local back = S.rules.worth(pad.kind, pad.level, S.cfg.back)
	clear(pad)
	if back > 0 then
		S.money:Grant(p, "Coins", back, function()
			return true
		end)
	end
	return true
end
function S:List(): { any }
	return pads
end
--- Everything off the pads, without money back, for a new round.
function S:Clear()
	for _, pad in pads do
		clear(pad)
	end
end
local function shoot(pad: any)
	local k, now = pad.kind, os.clock()
	local can = S.rules.at(k, pad.level)
	if k.does == "earn" then
		pad.ready = now + can.pace
		S.money:Earn(pad.owner, "Coins", math.floor(can.damage))
		return
	end
	local from = pad.part.Position + Vector3.new(0, 4 * k.scale, 0)
	local close = S.targets:Near(pad.part.Position, can.range, pad.owner)
	local one = nil
	for _, c in close do
		-- Towers leave players alone unless the game is about that.
		if (S.cfg.players or not c.who:IsA("Player")) and (not S.cfg.sight or S.targets:Clear(from, c.at, { pad.model, c.who })) then
			one = c
			break
		end
	end
	if not one then
		pad.ready = now + 0.1
		return
	end
	pad.ready = now + can.pace
	local way = (one.at - from) * Vector3.new(1, 0, 1)
	if way.Magnitude > 0.5 then
		local at = pad.model:GetPivot().Position
		pad.model:PivotTo(CFrame.lookAt(at, at + way))
	end
	local info = { by = pad.owner, kind = k.key, effect = if k.effect ~= "" then k.effect else nil, seconds = if k.seconds > 0 then k.seconds else nil }
	S.show:Show(if k.does == "chain" then "bolt" else "beam", k.element, { at = from, to = one.at, size = 0.35 })
	if k.does == "splash" then
		S.show:Show("burst", k.element, { at = one.at, size = k.radius })
		S.targets:Blast(one.at, k.radius, can.damage, info)
	elseif k.does == "chain" then
		local last, hit = one, { [one.who] = true }
		S.targets:Hurt(one.who, can.damage, info)
		for _ = 1, 3 do
			local nextOne = nil
			for _, c in S.targets:Near(last.at, k.radius, pad.owner) do
				if not hit[c.who] and (S.cfg.players or not c.who:IsA("Player")) then
					nextOne = c
					break
				end
			end
			if not nextOne then
				break
			end
			hit[nextOne.who] = true
			S.show:Show("bolt", k.element, { at = last.at, to = nextOne.at, size = 0.25 })
			S.targets:Hurt(nextOne.who, can.damage * 0.7, info)
			last = nextOne
		end
	else
		S.targets:Hurt(one.who, can.damage, info)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/towers"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.targets = ctx.systems["core/targets"]
	S.money = ctx.systems["economy/currency"]
	S.show = ctx.systems["fx/elements"]
	S.labels = ctx.systems["ui/labels"]
	S.zones = ctx.systems["world/triggers"]
	local signal = ctx.shared["core/signal"]
	S.Built, S.Upgraded = signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	local number = { kind = "integer", min = 1, max = #cfg.pads }
	S.net:Bind("towerbuild", { pad = number, kind = { kind = "string", max = 24 } }, function(p: Player, d: any)
		return S:Build(p, d.pad, d.kind)
	end)
	S.net:Bind("towerup", { pad = number }, function(p: Player, d: any)
		return S:Upgrade(p, d.pad)
	end)
	S.net:Bind("towersell", { pad = number }, function(p: Player, d: any)
		return S:Sell(p, d.pad)
	end)
	Players.PlayerRemoving:Connect(function(p)
		for _, pad in pads do
			if pad.owner == p then
				clear(pad)
			end
		end
	end)
end
function S:Start()
	for i, name in S.cfg.pads do
		local at = S.kit:Spot(name)
		local part = S.kit:Part("Pad" .. i, Vector3.new(6, 0.4, 6), CFrame.new(at.Position + Vector3.new(0, 0.2, 0)), Color3.fromHex(S.cfg.color))
		part.Transparency = 0.3
		local pad: any = { part = part, level = 0, ready = 0 }
		pads[i] = pad
		S.zones:Prompt(part, S.cfg.prompt, function(p: Player)
			open(p, i)
		end, 10, 0)
	end
	S.kit:Every(0.05, function()
		local now = os.clock()
		for _, pad in pads do
			if pad.kind and now >= pad.ready then
				shoot(pad)
			end
		end
	end)
end
return S
