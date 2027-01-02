--!strict
local Players = game:GetService("Players")
local S = {} :: any
local fighters: { [Player]: any } = {}
local weapons: { [string]: any } = {}
local function fighter(p: Player): any
	local f = fighters[p]
	if not f then
		f = { state = S.rules.new(), carry = {}, hand = nil }
		fighters[p] = f
	end
	return f
end
local function tell(p: Player)
	S.net:Send(p, "blades", { carry = fighter(p).carry })
end
function S:Give(p: Player, key: string): boolean
	local f = fighter(p)
	if not weapons[key] or f.carry[key] then
		return false
	end
	f.carry[key] = true
	tell(p)
	return true
end
function S:Take(p: Player, key: string?)
	local f = fighter(p)
	for name in table.clone(f.carry) do
		if key == nil or key == name then
			f.carry[name] = nil
		end
	end
	if f.hand and not f.carry[f.hand] then
		f.hand = nil
		S.kit:Grip(p, nil)
	end
	tell(p)
end
function S:Has(p: Player, key: string): boolean
	return fighter(p).carry[key] == true
end
local moves = { "slash", "slashback", "smash" }
local function swing(p: Player): boolean
	local f = fighter(p)
	local w = f.hand and weapons[f.hand]
	local root = S.kit:Body(p)
	if not w or not root or f.state.guard >= 0 or (S.effects and S.effects:Has(p, "stun")) then
		return false
	end
	local n = S.rules.swing(f.state, w, os.clock())
	if not n then
		return false
	end
	local last = n == w.combo and w.combo > 1
	if S.motion then
		S.motion:Play(p, if last then "smash" else moves[(n - 1) % 2 + 1])
	end
	task.delay(w.windup, function()
		-- The body may have moved on, been hit or fallen meanwhile.
		local now = S.kit:Body(p)
		if not now or f.hand ~= w.key or (S.effects and S.effects:Has(p, "stun")) then
			return
		end
		local from, look = now.Position, now.CFrame.LookVector
		local hits = 0
		for _, one in S.targets:Near(from, w.reach + 4, p) do
			if S.rules.within(from, look, one.at, one.r, w.reach, w.arc) and S.targets:Clear(from, one.at, { one.who }) then
				local away = (one.at - from) * Vector3.new(1, 0, 1)
				S.targets:Hurt(one.who, w.damage * (if last then w.finish else 1), {
					by = p,
					kind = "melee",
					crit = last,
					push = (if away.Magnitude > 0.1 then away.Unit else look) * w.push * (if last then 1.6 else 1) + Vector3.new(0, if last then 18 else 0, 0),
					effect = if w.effect ~= "" and (last or w.combo == 1) then w.effect else nil,
				})
				hits += 1
			end
		end
		S.net:Send("all", "swung", { who = p.UserId, weapon = w.key, last = last, hits = hits })
		S.Swung:Fire(p, w.key, hits)
	end)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/melee"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.targets = ctx.systems["core/targets"]
	S.effects = ctx.systems["core/effects"]
	S.motion = ctx.systems["player/motion"]
	local signal = ctx.shared["core/signal"]
	S.Swung, S.Parried = signal.new(), signal.new()
	for _, w in cfg.weapons do
		weapons[w.key] = w
	end
	S.net:Bind("blade", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local f = fighter(p)
		if d.key ~= "" and not f.carry[d.key] then
			return false
		end
		f.hand = if d.key == "" then nil else d.key
		f.state.guard = -9
		S.kit:Grip(p, if f.hand then weapons[f.hand].model else nil)
		return true
	end)
	S.net:Bind("bladeswing", {}, swing)
	S.net:Bind("bladeguard", { on = { kind = "boolean" } }, function(p: Player, d: any)
		local f = fighter(p)
		if not cfg.guard or not f.hand or not S.kit:Body(p) then
			return false
		end
		f.state.guard = if d.on then os.clock() else -9
		p:SetAttribute("Guard", if d.on then true else nil)
		if S.motion then
			if d.on then
				S.motion:Play(p, "press", true)
			else
				S.motion:Stop(p)
			end
		end
		return true
	end)
	-- A guard stands between every blow, shot or spell and the body.
	table.insert(S.targets.Factors, function(by: any, who: any, kind: string?): number
		if not by or not who:IsA("Player") or not fighters[who] or kind == "burn" then
			return 1
		end
		local root = S.kit:Body(who)
		local from = S.targets:At(by)
		if not root or not from then
			return 1
		end
		local way = (from - root.Position) * Vector3.new(1, 0, 1)
		local what = S.rules.guard(fighters[who].state, root.CFrame.LookVector, if way.Magnitude > 0.1 then way.Unit else root.CFrame.LookVector, os.clock(), cfg.parry)
		if what == "parry" and kind == "melee" then
			if S.effects then
				S.effects:Give(by, "stun", 1)
			end
			S.Parried:Fire(who, by)
			S.net:Send("all", "parried", { who = who.UserId })
			return 0
		end
		return if what == "open" then 1 else 1 - cfg.hold
	end)
	Players.PlayerRemoving:Connect(function(p)
		fighters[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		local function body()
			for _, w in S.cfg.weapons do
				if w.start then
					S:Give(p, w.key)
				end
			end
			local f = fighter(p)
			f.hand, f.state = nil, S.rules.new()
			p:SetAttribute("Guard", nil)
			S.net:Send(p, "blades", { carry = f.carry, fresh = true })
		end
		p.CharacterAdded:Connect(body)
		body()
	end)
end
return S
