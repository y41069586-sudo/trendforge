--!strict
local Players = game:GetService("Players")
local S = {} :: any
local users: { [Player]: any } = {}
local powers: { [string]: any } = {}
local function user(p: Player): any
	local u = users[p]
	if not u then
		u = { state = S.rules.new(S.cfg.energy, os.clock()), has = {} }
		users[p] = u
	end
	return u
end
local function tell(p: Player)
	local u = user(p)
	local energy = S.rules.energy(u.state, S.cfg.energy, S.cfg.regain, os.clock())
	S.net:Send(p, "powers", { has = u.has, energy = energy, charge = u.state.charge })
end
function S:Give(p: Player, key: string): boolean
	local u = user(p)
	if not powers[key] or u.has[key] then
		return false
	end
	u.has[key] = true
	tell(p)
	return true
end
function S:Take(p: Player, key: string?)
	local u = user(p)
	for name in table.clone(u.has) do
		if key == nil or key == name then
			u.has[name] = nil
		end
	end
	tell(p)
end
function S:Has(p: Player, key: string): boolean
	return user(p).has[key] == true
end
-- Each kind of power: fn(player, power, body, aimed point, direction).
local acts: { [string]: (Player, any, BasePart, Vector3, Vector3) -> () } = {}
local function info(p: Player, w: any, way: Vector3?): any
	return { by = p, kind = w.key, effect = if w.effect ~= "" then w.effect else nil, seconds = if w.seconds > 0 then w.seconds else nil, push = if way and w.push ~= 0 then way * w.push + Vector3.new(0, math.abs(w.push) * 0.3, 0) else nil }
end
function acts.bolt(p, w, root, _at, way)
	local from = root.Position + Vector3.new(0, 1, 0)
	local who, to = S.targets:Ray(from, way, w.range, p, 1)
	S.show:Show(if w.element == "lightning" then "bolt" else "beam", w.element, { at = from, to = to, size = 0.5 })
	S.show:Show("burst", w.element, { at = to, size = math.max(3, w.radius) })
	if w.radius > 0 then
		local how = info(p, w, nil)
		how.lift = w.push
		S.targets:Blast(to, w.radius, w.amount, how)
	elseif who then
		S.targets:Hurt(who, w.amount, info(p, w, way))
	end
end
function acts.blast(p, w, root)
	local how = info(p, w, nil)
	how.lift = w.push
	S.show:Show("burst", w.element, { at = root.Position, size = w.radius })
	S.targets:Blast(root.Position, w.radius, w.amount, how)
end
-- A spot in the distance, with a moment to get away from it.
function acts.strike(p, w, _root, at)
	local spot = S.kit:Ground(at)
	S.show:Show("field", w.element, { at = spot, size = w.radius, seconds = 0.8 })
	task.delay(0.8, function()
		S.show:Show("bolt", w.element, { at = spot + Vector3.new(0, 60, 0), to = spot, size = 1 })
		S.show:Show("burst", w.element, { at = spot + Vector3.new(0, 2, 0), size = w.radius })
		local how = info(p, w, nil)
		how.lift = w.push
		S.targets:Blast(spot + Vector3.new(0, 1, 0), w.radius, w.amount, how)
	end)
end
function acts.field(p, w, _root, at)
	local spot = S.kit:Ground(at)
	local seconds = math.max(1, w.seconds)
	S.show:Show("field", w.element, { at = spot, size = w.radius, seconds = seconds })
	task.spawn(function()
		for _ = 1, math.floor(seconds / 0.5) do
			task.wait(0.5)
			if not p.Parent then
				return
			end
			for _, one in S.targets:Near(spot + Vector3.new(0, 2, 0), w.radius, p) do
				S.targets:Hurt(one.who, w.amount / 2, { by = p, kind = w.key, effect = if w.effect ~= "" then w.effect else nil, seconds = 1 })
			end
		end
	end)
end
function acts.dash(p, w, root, _at, way)
	local flat = (way * Vector3.new(1, 0, 1)).Unit
	local from = root.Position
	S.kit:Push(p, flat * w.push + Vector3.new(0, 12, 0))
	S.show:Show("beam", w.element, { at = from, to = from + flat * w.range, size = 1 })
	if w.amount > 0 then
		for _, one in S.targets:Near(from + flat * w.range / 2, w.range / 2 + 3, p) do
			local along = math.clamp((one.at - from):Dot(flat), 0, w.range)
			if (one.at - from - flat * along).Magnitude <= one.r + 3 then
				S.targets:Hurt(one.who, w.amount, info(p, w, nil))
			end
		end
	end
end
function acts.leap(p, w, root, _at, way)
	S.kit:Push(p, (way * Vector3.new(1, 0, 1)) * w.push * 0.5 + Vector3.new(0, w.push, 0))
	S.show:Show("burst", w.element, { at = root.Position - Vector3.new(0, 2, 0), size = 4 })
end
-- Never into a wall: it stops in front of it.
function acts.blink(p, w, root, at, _way)
	local flat = (at - root.Position) * Vector3.new(1, 0, 1)
	local way = if flat.Magnitude > 1 then flat.Unit else root.CFrame.LookVector
	local _, to = S.targets:Ray(root.Position, way, math.min(w.range, math.max(4, flat.Magnitude)), p, -99)
	to = S.kit:Ground(to - way * 2) + Vector3.new(0, 3, 0)
	S.show:Show("burst", w.element, { at = root.Position, size = 4 })
	root.CFrame = CFrame.lookAt(to, to + way)
	S.show:Show("burst", w.element, { at = to, size = 4 })
end
function acts.heal(p, w, root)
	S.show:Show("burst", w.element, { at = root.Position, size = math.max(3, w.radius) })
	for _, q in Players:GetPlayers() do
		local at = S.targets:At(q)
		if q == p or (w.radius > 0 and at and (at - root.Position).Magnitude <= w.radius and not S.targets:Hostile(p, q)) then
			S.targets:Heal(q, w.amount)
			if w.effect ~= "" then
				S.effects:Give(q, w.effect, if w.seconds > 0 then w.seconds else nil, p)
			end
		end
	end
end
function acts.self(p, w, root)
	S.effects:Give(p, w.effect, if w.seconds > 0 then w.seconds else nil, p)
	S.show:Show("burst", w.element, { at = root.Position, size = 4 })
end
function acts.wall(p, w, root, _at, way)
	local flat = (way * Vector3.new(1, 0, 1)).Unit
	local at = S.kit:Ground(root.Position + flat * 7)
	local high = math.max(5, w.radius)
	local wall = S.kit:Part("Wall", Vector3.new(high * 1.6, high, 1.5), CFrame.lookAt(at, at + flat) + Vector3.new(0, high / 2, 0), Color3.fromHex(S.looks[w.element].main))
	wall.CanCollide, wall.CanQuery = true, true
	wall.Transparency = 0.25
	local model = Instance.new("Model")
	model.Name = "PowerWall"
	wall.Parent = model
	model.PrimaryPart = wall
	model.Parent = S.kit.folder
	S.targets:Add(model, { health = math.max(1, w.amount), team = S.targets:Side(p) or "players", name = w.name })
	task.delay(math.max(1, w.seconds), function()
		model:Destroy()
	end)
end
--- A new kind of power for this game: fn(player, power, root, at, way).
function S:Kind(name: string, fn: any)
	acts[name] = fn
end
function S:Use(p: Player, key: string, at: Vector3): (boolean, string?)
	local u, w = user(p), powers[key]
	local root = S.kit:Body(p)
	if not w or not u.has[key] or not root then
		return false, "none"
	end
	if S.effects:Has(p, "stun") or S.effects:Has(p, "silence") then
		return false, "silence"
	end
	local why = S.rules.use(u.state, w, S.cfg.energy, S.cfg.regain, os.clock())
	if why then
		return false, why
	end
	local way = at - (root.Position + Vector3.new(0, 1, 0))
	way = if way.Magnitude > 0.5 then way.Unit else root.CFrame.LookVector
	if (at - root.Position).Magnitude > w.range then
		at = root.Position + way * w.range
	end
	if S.motion then
		S.motion:Play(p, if w.kind == "blast" or w.kind == "leap" then "smash" else "cast")
	end
	local act = assert(acts[w.kind], "No power of the kind " .. w.kind)
	act(p, w, root, at, way)
	S.Used:Fire(p, key, at)
	tell(p)
	return true, nil
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/powers"]
	S.looks = ctx.shared["fx/elements"].looks
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.targets = ctx.systems["core/targets"]
	S.effects = ctx.systems["core/effects"]
	S.show = ctx.systems["fx/elements"]
	S.motion = ctx.systems["player/motion"]
	S.Used = ctx.shared["core/signal"].new()
	for _, w in cfg.powers do
		powers[w.key] = w
	end
	local far = { kind = "number", min = -20000, max = 20000 }
	S.net:Bind("power", { key = { kind = "string", max = 24 }, x = far, y = far, z = far }, function(p: Player, d: any)
		local ok, why = S:Use(p, d.key, Vector3.new(d.x, d.y, d.z))
		if not ok then
			S.net:Send(p, "powerno", { why = why, key = d.key })
		end
		return ok
	end)
	S.targets.Hurted:Connect(function(_who: any, amount: number, by: any)
		if by and by:IsA("Player") and users[by] then
			local charge = users[by].state.charge
			for key in users[by].has do
				local most = powers[key].charge
				if most > 0 and (charge[key] or 0) < most then
					charge[key] = math.min(most, (charge[key] or 0) + amount)
					if charge[key] >= most then
						tell(by)
					end
				end
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(p)
		users[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		for _, w in S.cfg.powers do
			if w.start then
				user(p).has[w.key] = true
			end
		end
		tell(p)
	end)
end
return S
