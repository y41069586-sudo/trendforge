--!strict
-- Enemies in waves: along a way to a base, or after the players.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local S = {} :: any
local kinds: { [string]: any } = {}
local foes: { any } = {}
local path: { Vector3 } = {}
local spawns: { Vector3 } = {}
local base: Model? = nil
local wave, run = 0, 0
local coming = 0
local function show(text: string?)
	local root = ReplicatedStorage:WaitForChild("Trendforge")
	root:SetAttribute("Wave", wave)
	root:SetAttribute("WaveLeft", coming + #foes)
	if text then
		root:SetAttribute("WaveText", text)
	end
end
local function spawnOne(key: string, strong: number)
	local k = kinds[key]
	local at = if #path > 0 then path[1] else spawns[math.random(#spawns)]
	local w = S.walk:Add({ model = k.model, limbs = k.limbs, at = at, speed = k.speed, scale = k.scale, fly = k.fly, name = k.name, health = math.floor(k.health * strong), team = "waves" })
	local foe = { w = w, kind = k, strong = strong, hurt = {}, ready = 0, strike = nil :: any }
	table.insert(foes, foe)
	if #path > 1 then
		local rest = {}
		for i = 2, #path do
			table.insert(rest, path[i])
		end
		S.walk:Along(w, rest, function()
			foe.there = true
		end)
	end
	show()
	S.Came:Fire(w.model, key)
end
local function gone(foe: any, fell: boolean)
	local i = table.find(foes, foe)
	if i then
		table.remove(foes, i)
	end
	S.walk:Remove(foe.w, fell)
	show()
end
function S:Wave(): number
	return wave
end
function S:Left(): number
	return coming + #foes
end
--- Lets one more enemy come, for bosses of an own rule.
function S:Send(key: string, strong: number?)
	assert(kinds[key], "There is no enemy " .. key)
	spawnOne(key, strong or 1)
end
--- Ends everything that runs. The next :Begin starts with the first wave.
function S:Stop()
	run += 1
	wave, coming = 0, 0
	for _, foe in table.clone(foes) do
		gone(foe, false)
	end
	show("")
end
local function repair()
	if S.cfg.base.model ~= "" then
		if base then
			base:Destroy()
		end
		local b = S.cfg.base
		base = S.kit:Make(b.model, CFrame.new(S.kit:Spot(b.spot).Position), b.scale, true)
		S.targets:Add(base, { health = b.health, team = "players", name = b.name })
	end
end
--- Starts from the first wave, or from another one.
function S:Begin(from: number?)
	S:Stop()
	repair()
	local mine = run
	wave = (from or 1) - 1
	task.spawn(function()
		show("")
		task.wait(S.cfg.first)
		while run == mine do
			if #Players:GetPlayers() == 0 then
				task.wait(1)
				continue
			end
			wave += 1
			local groups, strong = S.rules.plan(S.cfg.waves, wave, #Players:GetPlayers(), S.cfg.perPlayer, S.cfg.growth)
			coming = 0
			for _, g in groups do
				coming += g.count
			end
			show("")
			S.Began:Fire(wave)
			S.kit:Say("all", `{S.cfg.word} {wave}`, "chapter")
			for _, g in groups do
				for _ = 1, g.count do
					if run ~= mine then
						return
					end
					coming -= 1
					spawnOne(g.kind, strong)
					task.wait(g.gap)
				end
			end
			while run == mine and #foes > 0 do
				task.wait(0.2)
			end
			if run ~= mine then
				return
			end
			S.Cleared:Fire(wave)
			for _, p in Players:GetPlayers() do
				if S.cfg.prize > 0 then
					S.money:Earn(p, "Coins", S.cfg.prize * wave)
				end
				if S.rewards then
					S.rewards:Count(p, "Waves", 1)
				end
			end
			if wave >= #S.cfg.waves and not S.cfg.endless then
				S.Won:Fire(wave)
				S.kit:Say("all", S.cfg.won, "chapter")
				show(S.cfg.won)
				if S.cfg.again > 0 then
					task.wait(S.cfg.again)
					if run == mine then
						S:Begin()
					end
				end
				return
			end
			task.wait(S.cfg.rest)
		end
	end)
end
local function lost()
	local at = wave
	S.Lost:Fire(at)
	S:Stop()
	S.kit:Say("all", S.cfg.lost, "chapter")
	show(S.cfg.lost)
	local mine = run
	if S.cfg.again > 0 then
		task.delay(S.cfg.again, function()
			if run == mine then
				S:Begin()
			end
		end)
	end
end
local function think(foe: any)
	local w, k = foe.w, foe.kind
	local now = os.clock()
	if foe.strike then
		if now >= foe.strike.at then
			local who = foe.strike.who
			foe.strike = nil
			S.walk:Act(w, "recover", 0.4)
			-- Whoever stepped back in time is not hit.
			local at = S.targets:At(who)
			if at and S.targets:Alive(who) and ((at - w.at) * Vector3.new(1, 0, 1)).Magnitude <= k.reach + 3 + (if who == base then 10 else 0) then
				S.targets:Hurt(who, k.damage * foe.strong, { by = w.model, kind = k.key, push = if who:IsA("Player") then w.look * 24 + Vector3.new(0, 10, 0) else nil })
			end
		end
		return
	end
	local who, far: number = nil, math.huge
	for _, p in if S.cfg.hunt or #path == 0 then Players:GetPlayers() else {} do
		local at = S.targets:Alive(p) and S.targets:At(p)
		local d = if at then ((at - w.at) * Vector3.new(1, 0, 1)).Magnitude else math.huge
		if d < far and (S.cfg.hunt or d < 400) then
			who, far = p, d
		end
	end
	if (#path > 0 or not who) and base and (foe.there or not S.cfg.hunt) then
		if #path > 0 and not foe.there then
			return
		end
		local d = ((base:GetPivot().Position - w.at) * Vector3.new(1, 0, 1)).Magnitude
		who, far = base, math.max(0, d - 6)
	end
	if not who then
		return
	end
	local reach = k.reach
	if far > reach then
		S.walk:Go(w, S.targets:At(who), if who == base then 6 + reach * 0.8 else reach * 0.8)
	elseif now >= foe.ready and not (S.effects and S.effects:Has(w.model, "stun")) then
		foe.ready = now + k.pace
		S.walk:Go(w, nil)
		S.walk:Face(w, S.targets:At(who))
		S.walk:Act(w, "warn", k.warn)
		foe.strike = { who = who, at = now + k.warn }
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["combat/waves"]
	S.kit = ctx.systems["core/kit"]
	S.walk = ctx.systems["npc/walkers"]
	S.targets = ctx.systems["core/targets"]
	S.effects = ctx.systems["core/effects"]
	S.money = ctx.systems["economy/currency"]
	S.rewards = ctx.systems["economy/rewards"]
	local signal = ctx.shared["core/signal"]
	S.Came = signal.new()
	S.Began = signal.new()
	S.Cleared = signal.new()
	S.Lost = signal.new()
	S.Won = signal.new()
	S.Beaten = signal.new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	for _, name in cfg.path do
		table.insert(path, S.kit:Spot(name).Position)
	end
	for _, name in cfg.spawns do
		table.insert(spawns, S.kit:Spot(name).Position)
	end
	assert(#path > 1 or #spawns > 0, "Waves need a path of two spots or a spawn")
	for _, w in cfg.waves do
		for _, g in w.groups do
			assert(kinds[g.kind], "There is no enemy " .. g.kind)
		end
	end
	S.targets.Hurted:Connect(function(who: any, amount: number, by: any)
		for _, foe in foes do
			if foe.w.model == who and by and by:IsA("Player") then
				foe.hurt[by] = (foe.hurt[by] or 0) + amount
			end
		end
	end)
	S.targets.Fell:Connect(function(who: any, by: any)
		if who == base then
			lost()
			return
		end
		for _, foe in foes do
			if foe.w.model == who then
				-- Everybody who helped is paid, not only the last one.
				for p in foe.hurt do
					if p.Parent == Players and foe.kind.reward > 0 then
						S.money:Earn(p, "Coins", foe.kind.reward)
					end
					if S.rewards then
						S.rewards:Count(p, "Beaten", 1)
					end
				end
				S.Beaten:Fire(who, by, foe.kind.key)
				gone(foe, true)
				return
			end
		end
	end)
end
function S:Start()
	show("")
	S.kit:Every(0.1, function()
		for _, foe in table.clone(foes) do
			think(foe)
			-- Without a base, whoever gets through the way is gone and counts against all.
			if foe.there and not base and not S.cfg.hunt then
				gone(foe, false)
				S.Passed += 1
				if S.cfg.lives > 0 and S.Passed >= S.cfg.lives then
					S.Passed = 0
					lost()
				end
			end
		end
	end)
	if S.cfg.auto then
		while #Players:GetPlayers() == 0 do
			task.wait(0.5)
		end
		S:Begin()
	end
end
S.Passed = 0
return S
