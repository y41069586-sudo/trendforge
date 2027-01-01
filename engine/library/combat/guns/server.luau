--!strict
-- Guns. The device says where it aims, everything else is decided here.
local Players = game:GetService("Players")
local S = {} :: any
type Shooter = { carry: { [string]: any }, hand: string?, down: boolean, aim: Vector3, seen: number }
local shooters: { [Player]: Shooter } = {}
local guns: { [string]: any } = {}
local dice = Random.new()
local function shooter(p: Player): Shooter
	local s = shooters[p]
	if not s then
		s = { carry = {}, down = false, aim = Vector3.zero, seen = 0 } :: any
		shooters[p] = s
	end
	return s
end
local function tell(p: Player)
	local s = shooter(p)
	local out = {}
	for key, state in s.carry do
		out[key] = state.rounds
	end
	S.net:Send(p, "guns", { carry = out, hand = s.hand or "" })
end
--- Puts a gun into the bar of a player. What was lost by falling comes back with :Give.
function S:Give(p: Player, key: string): boolean
	local s = shooter(p)
	if not guns[key] or s.carry[key] then
		return false
	end
	s.carry[key] = S.rules.new(guns[key])
	tell(p)
	return true
end
function S:Take(p: Player, key: string?)
	local s = shooter(p)
	for name in table.clone(s.carry) do
		if key == nil or name == key then
			s.carry[name] = nil
		end
	end
	if s.hand and not s.carry[s.hand] then
		s.hand, s.down = nil, false
		S.kit:Grip(p, nil)
	end
	tell(p)
end
function S:Has(p: Player, key: string): boolean
	return shooter(p).carry[key] ~= nil
end
local function land(p: Player, gun: any, who: any, at: Vector3, from: Vector3, way: Vector3)
	local info = { by = p, kind = gun.key, effect = if gun.effect ~= "" then gun.effect else nil, push = if gun.push > 0 then way * gun.push else nil } :: any
	if gun.splash > 0 then
		info.push = nil
		info.lift = gun.push
		S.targets:Blast(at, gun.splash, gun.damage, info)
		return
	end
	if who then
		local middle = S.targets:At(who)
		local head = who:IsA("Player") and middle and at.Y > middle.Y + 1.1
		info.crit = head
		S.targets:Hurt(who, gun.damage * S.rules.falloff(gun, (at - from).Magnitude) * (if head then gun.head else 1), info)
	end
end
-- A slow shot flies for everybody the same, piece by piece.
local function fly(p: Player, gun: any, from: Vector3, way: Vector3)
	local at, gone = from, 0
	while gone < gun.range and p.Parent do
		local dt = task.wait(0.05)
		local leap = math.min(gun.speed * dt, gun.range - gone)
		local who, hit = S.targets:Ray(at, way, leap, p, 0.6)
		gone += leap
		if who or (hit - at).Magnitude < leap - 0.05 then
			S.net:Send("all", "shothit", { at = hit, element = gun.element, size = math.max(2, gun.splash) })
			land(p, gun, who, hit, from, way)
			return
		end
		at = hit
		way = (way * gun.speed - Vector3.new(0, gun.drop * dt, 0)).Unit
	end
	if gun.splash > 0 then
		land(p, gun, nil, at, from, way)
	end
end
local function shoot(p: Player): boolean
	local s = shooter(p)
	local gun = s.hand and guns[s.hand]
	local root, human = S.kit:Body(p)
	if not gun or not root or not human or (S.effects and (S.effects:Has(p, "stun") or S.effects:Has(p, "silence"))) then
		return false
	end
	if not S.rules.fire(s.carry[gun.key], gun, os.clock()) then
		return false
	end
	local from = root.Position + Vector3.new(0, 1.4, 0)
	local way = s.aim - from
	if way.Magnitude < 1 then
		way = root.CFrame.LookVector
	end
	local ends = {}
	for _ = 1, gun.pellets do
		local dir = S.rules.spread(way, gun.spread, dice:NextNumber(), dice:NextNumber())
		if gun.speed > 0 then
			table.insert(ends, from + dir * gun.range)
			task.spawn(fly, p, gun, from, dir)
		else
			local who, at = S.targets:Ray(from, dir, gun.range, p, 0.5)
			table.insert(ends, at)
			land(p, gun, who, at, from, dir)
		end
	end
	S.net:Send("all", "shot", { who = p.UserId, gun = gun.key, from = from, ends = ends, rounds = s.carry[gun.key].rounds, filled = s.carry[gun.key].filled > os.clock() })
	S.Fired:Fire(p, gun.key)
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/guns"]
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.targets = ctx.systems["core/targets"]
	S.effects = ctx.systems["core/effects"]
	S.Fired = ctx.shared["core/signal"].new()
	for _, gun in cfg.guns do
		guns[gun.key] = gun
	end
	S.net:Bind("gunhand", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local s = shooter(p)
		if d.key ~= "" and not s.carry[d.key] then
			return false
		end
		s.hand, s.down = if d.key == "" then nil else d.key, false
		S.kit:Grip(p, if s.hand then guns[s.hand].model else nil, CFrame.Angles(math.rad(-90), 0, 0))
		return true
	end)
	local far = { kind = "number", min = -20000, max = 20000 }
	S.net:Bind("gunfire", { down = { kind = "boolean" }, x = far, y = far, z = far }, function(p: Player, d: any)
		local s = shooter(p)
		if not s.hand then
			return false
		end
		local fresh = d.down and not s.down
		s.aim, s.down, s.seen = Vector3.new(d.x, d.y, d.z), d.down, os.clock()
		return if fresh then shoot(p) else true
	end)
	S.net:Bind("gunfill", {}, function(p: Player)
		local s = shooter(p)
		local gun = s.hand and guns[s.hand]
		if not gun or not S.rules.reload(s.carry[gun.key], gun, os.clock()) then
			return false
		end
		S.net:Send("all", "gunfill", { who = p.UserId, gun = gun.key })
		return true
	end)
	Players.PlayerRemoving:Connect(function(p)
		shooters[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		local function body()
			for _, gun in S.cfg.guns do
				if gun.start then
					S:Give(p, gun.key)
				end
			end
			local s = shooter(p)
			s.hand, s.down = nil, false
			for key in s.carry do
				s.carry[key] = S.rules.new(guns[key])
			end
			tell(p)
		end
		p.CharacterAdded:Connect(body)
		body()
	end)
	-- Whoever holds the trigger of an automatic gun fires on.
	S.kit:Every(0.03, function()
		for p, s in shooters do
			local gun = s.hand and guns[s.hand]
			if s.down and gun and gun.auto then
				if os.clock() - s.seen > 0.6 then
					s.down = false
				else
					shoot(p)
				end
			end
		end
	end)
end
return S
