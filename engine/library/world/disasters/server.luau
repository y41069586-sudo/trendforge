--!strict
-- Says what comes when, and what it does to people. The devices draw it.
local Players = game:GetService("Players")
local S = {} :: any
type Run = { kind: any, from: number, till: number, seed: number, began: boolean, lives: { [Player]: boolean }, mark: number, falls: number }
local run: Run? = nil
local kinds: { [string]: any } = {}
local dice = Random.new()
local before: string? = nil
local rest = 0
local marks = 0
local function now(): number
	return workspace:GetServerTimeNow()
end
local function tell(to: any)
	local r = run
	S.net:Send(to, "disaster", if r then { key = r.kind.key, from = r.from, till = r.till, seed = r.seed, at = S.at, mark = r.mark } else { key = "" })
end
local function flat(v: Vector3): Vector3
	return v * Vector3.new(1, 0, 1)
end
--- What is going on: {key, kind, share}, share below 0 while it is only announced. nil for nothing.
function S:Now(): any
	local r = run
	return if r then { key = r.kind.key, kind = r.kind, share = (now() - r.from) / (r.till - r.from) } else nil
end
local function inside(at: Vector3): boolean
	return flat(at - S.at).Magnitude <= S.cfg.radius
end
local function finish(pay: boolean)
	local r = run
	if not r then
		return
	end
	run = nil
	rest = os.clock() + S.cfg.every
	tell("all")
	S.card:Hide("all", "disaster")
	local lives = {}
	for p in if pay and r.began then r.lives else {} do
		if p.Parent and S.targets:Alive(p) then
			table.insert(lives, p)
			S.rewards:Count(p, "Survived", 1)
			S.prizes:Give(p, S.cfg.gives, if S.cfg.survived ~= "" then S.cfg.survived else false)
		end
	end
	S.Ended:Fire(r.kind.key, lives)
end
--- Starts one after its warning. Without a key a random one. false while another is going on.
function S:Begin(key: string?): boolean
	if run or #S.cfg.kinds == 0 then
		return false
	end
	local kind = if key then assert(kinds[key], "There is no disaster " .. key) else S.rules.next(S.cfg.kinds, before, dice:NextNumber())
	if not kind then
		return false
	end
	before = kind.key
	marks += 1
	local from = now() + S.cfg.warn
	run = { kind = kind, from = from, till = from + kind.seconds, seed = dice:NextNumber(), began = false, lives = {}, mark = marks, falls = from }
	tell("all")
	S.card:Show("all", "disaster", { place = "top", title = kind.name, about = if kind.hint ~= "" then kind.hint else nil, seconds = S.cfg.warn + kind.seconds })
	S.Warned:Fire(kind.key)
	return true
end
--- Ends it early. Nobody is paid for half of it.
function S:End()
	finish(false)
end
local function fall(r: Run)
	local k = r.kind
	local spread = S.cfg.radius * math.sqrt(dice:NextNumber())
	local turn = dice:NextNumber() * math.pi * 2
	local at = S.at + Vector3.new(math.sin(turn), 0, math.cos(turn)) * spread
	-- Every third one comes down near somebody, else a big map would be safe everywhere.
	local list = Players:GetPlayers()
	if dice:NextNumber() < 0.34 and #list > 0 then
		local root = S.kit:Body(list[dice:NextInteger(1, #list)])
		if root and inside(root.Position) then
			at = root.Position + Vector3.new(dice:NextNumber(-1, 1), 0, dice:NextNumber(-1, 1)) * k.size
		end
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { workspace:WaitForChild("Map") }
	local hit = workspace:Raycast(Vector3.new(at.X, S.at.Y + 200, at.Z), Vector3.new(0, -260, 0), params)
	local down = if hit then hit.Position else Vector3.new(at.X, S.at.Y, at.Z)
	S.net:Send("all", "debris", { key = k.key, at = down, lands = now() + 1.4, size = k.size })
	task.delay(1.4, function()
		S.targets:Blast(down, k.size, k.damage, { kind = k.key, lift = k.power })
		S.Landed:Fire(down, k.key)
	end)
end
-- What it does to one body in a slice of time.
local function touch(r: Run, p: Player, root: BasePart, dt: number, share: number)
	local k, at = r.kind, root.Position
	local feet = at.Y - 2.8 - S.at.Y
	local harm, push = false, nil :: Vector3?
	if k.shape == "rise" then
		harm = feet < k.high * S.rules.level(share) - 0.6
	elseif k.shape == "whirl" then
		local eye = S.at + S.rules.whirl(r.seed * 20, now() - r.from, S.cfg.radius)
		local away = flat(at - eye)
		if away.Magnitude < k.size then
			harm = true
			local side = if away.Magnitude > 0.1 then away.Unit else Vector3.xAxis
			push = Vector3.new(-side.Z, 0, side.X) * k.power + Vector3.new(0, k.power * 0.8, 0)
		elseif away.Magnitude < k.size * 3 then
			push = -away.Unit * k.power * 0.25
		end
	elseif k.shape == "wave" then
		local way, far = S.rules.wave(r.seed, share, S.cfg.radius)
		local off = flat(at - S.at):Dot(way) - far
		if math.abs(off) < k.size / 2 + math.abs(S.cfg.radius * 2 / k.seconds) * dt and feet < k.high * S.rules.crest(share) then
			harm, push = true, way * k.power + Vector3.new(0, k.power * 0.3, 0)
		end
	elseif k.shape == "quake" then
		harm = true
		if dice:NextNumber() < dt * 1.5 then
			push = Vector3.new(dice:NextNumber(-1, 1), 0.5, dice:NextNumber(-1, 1)) * k.power * 0.5
		end
	end
	if push then
		S.kit:Push(p, push)
	end
	if harm and k.damage > 0 then
		S.targets:Hurt(p, k.damage * dt, { kind = k.key })
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/disasters"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.targets = ctx.systems["core/targets"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.card = ctx.systems["ui/card"]
	local signal = ctx.shared["core/signal"]
	S.Warned, S.Began, S.Ended, S.Landed = signal.new(), signal.new(), signal.new(), signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	S.rewards:Track("Survived")
	S.targets.Fell:Connect(function(who: any)
		if run then
			run.lives[who] = nil :: any
		end
	end)
end
function S:Start()
	S.at = S.kit:Ground(S.kit:Spot(S.cfg.spot).Position)
	rest = os.clock() + S.cfg.every
	S.kit:Each(function(p: Player)
		if run then
			tell(p)
		end
		p.CharacterAdded:Connect(function()
			-- Whoever comes back to life did not live through it.
			if run and run.began then
				run.lives[p] = nil :: any
			end
		end)
	end)
	S.kit:Every(0.2, function(dt: number)
		local r = run
		if not r then
			if S.cfg.every > 0 and os.clock() >= rest and #Players:GetPlayers() > 0 then
				S:Begin()
			end
			return
		end
		local at = now()
		if at < r.from then
			return
		end
		if not r.began then
			r.began = true
			for _, p in Players:GetPlayers() do
				local root = S.kit:Body(p)
				if root and inside(root.Position) then
					r.lives[p] = true
				end
			end
			S.Began:Fire(r.kind.key)
		end
		if at >= r.till then
			finish(true)
			return
		end
		local share = (at - r.from) / (r.till - r.from)
		if r.kind.shape == "fall" then
			while r.falls <= at and r.till - r.falls > 1.5 do
				r.falls += 1 / r.kind.rate
				fall(r)
			end
			return
		end
		for _, p in Players:GetPlayers() do
			local root = S.kit:Body(p)
			if root and inside(root.Position) then
				touch(r, p, root, dt, share)
			end
		end
	end)
end
return S
