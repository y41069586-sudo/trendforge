--!strict
-- Effects on players and on things, for a while or as long as something is worn.
local Players = game:GetService("Players")
local S = {} :: any
type State = { list: any, bonus: { [string]: { [string]: number } }, walk: { base: number, last: number }?, jump: { base: number, last: number }?, size: number, told: string }
local states: { [any]: State } = {}
local function stateOf(who: any): State
	local had = states[who]
	if had then
		return had
	end
	local s: any = { list = {}, bonus = {}, size = 1, told = "" }
	states[who] = s
	do
		if not who:IsA("Player") then
			who.Destroying:Once(function()
				states[who] = nil
			end)
		end
	end
	return s
end
--- speed, jump, damage, taken, coins, size, luck as factors, heal and tags.
function S:Total(who: any): any
	local s = states[who]
	return S.rules.total(if s then s.list else {}, S.kinds, if s then s.bonus else nil)
end
function S:Factor(who: any, stat: string): number
	return if states[who] then S:Total(who)[stat] or 1 else 1
end
function S:Has(who: any, key: string): boolean
	local s = states[who]
	return s ~= nil and (s.list[key] ~= nil or S:Total(who).tags[key] == true)
end
local function tell(who: any, s: State)
	local out = {}
	for key, one in s.list do
		-- Server time, so every device counts down the same.
		table.insert(out, `{key}:{math.floor((workspace:GetServerTimeNow() + one.till - os.clock()) * 10) / 10}:{one.stacks}`)
	end
	table.sort(out)
	local text = table.concat(out, ";")
	if text ~= s.told then
		s.told = text
		who:SetAttribute("Effects", if text == "" then nil else text)
	end
end
-- Others set the speed too. What is not our last value is their new one.
local function keep(had: { base: number, last: number }?, now: number, factor: number): { base: number, last: number }
	local base = if had and math.abs(now - had.last) < 0.01 then had.base else now
	return { base = base, last = base * factor }
end
local function apply(who: any, s: State)
	local all = S:Total(who)
	local body: any = if who:IsA("Player") then who.Character else who
	local human = body and body:FindFirstChildOfClass("Humanoid")
	if human and human.Health > 0 then
		if all.speed ~= 1 or s.walk then
			local w = keep(s.walk, human.WalkSpeed, all.speed)
			human.WalkSpeed = w.last
			s.walk = if all.speed ~= 1 then w else nil
		end
		if all.jump ~= 1 or s.jump then
			local j = keep(s.jump, human.JumpHeight, all.jump)
			human.JumpHeight = j.last
			s.jump = if all.jump ~= 1 then j else nil
		end
	end
	if body and body:IsA("Model") and math.abs(all.size - s.size) > 0.01 then
		body:ScaleTo(body:GetScale() / s.size * all.size)
		s.size = all.size
	end
	if S.money and who:IsA("Player") then
		S.money:Boost(who, "effects", all.coins)
	end
	tell(who, s)
end
--- Starts an effect or renews it. Whoever is immune gets nothing bad.
function S:Give(who: any, key: string, seconds: number?, by: any?): boolean
	local kind = S.kinds[key]
	assert(kind, "There is no effect " .. key)
	local s = stateOf(who)
	if not kind.good and s.list.immune then
		return false
	end
	local fresh = S.rules.give(s.list, kind, os.clock(), seconds, by)
	apply(who, s)
	if fresh then
		S.Began:Fire(who, key, by)
	end
	return true
end
--- Ends one effect, or all bad ones with nil.
function S:Clear(who: any, key: string?)
	local s = states[who]
	for name in if s then table.clone(s.list) else {} do
		if name == key or (key == nil and not S.kinds[name].good) then
			s.list[name] = nil
			S.Ended:Fire(who, name)
		end
	end
	if s then
		apply(who, s)
	end
end
--- A lasting factor with the name of its source: {damage = 1.2, speed = 1.1}. nil takes it away.
function S:Bonus(who: any, source: string, stats: { [string]: number }?)
	local s = stateOf(who)
	s.bonus[source] = stats :: any
	apply(who, s)
end
-- Without core/targets an effect hurts on its own.
function S.Hurts(who: any, amount: number, _by: any, _key: string)
	local body: any = if who:IsA("Player") then who.Character else who
	local human = body and body:FindFirstChildOfClass("Humanoid")
	if human then
		human:TakeDamage(amount)
	end
end
function S.Heals(who: any, amount: number)
	local body: any = if who:IsA("Player") then who.Character else who
	local human = body and body:FindFirstChildOfClass("Humanoid")
	if human and human.Health > 0 then
		human.Health = math.min(human.MaxHealth, human.Health + amount)
	end
end
function S:Init(cfg: any, ctx: any)
	S.rules = ctx.shared["core/effects"]
	S.kinds = S.rules.kinds(cfg.kinds)
	S.kit = ctx.systems["core/kit"]
	S.money = ctx.systems["economy/currency"]
	local signal = ctx.shared["core/signal"]
	S.Began, S.Ended = signal.new(), signal.new()
	Players.PlayerRemoving:Connect(function(p)
		states[p] = nil
	end)
end
function S:Start()
	S.kit:Each(function(p: Player)
		-- A new body has the usual size and speed, what was running is over.
		p.CharacterAdded:Connect(function()
			local s = states[p]
			if s then
				for key in table.clone(s.list) do
					s.list[key] = nil
					S.Ended:Fire(p, key)
				end
				s.walk, s.jump, s.size = nil, nil, 1
				task.wait(0.1)
				apply(p, s)
			end
		end)
	end)
	local beat = 0
	S.kit:Every(0.1, function()
		beat += 1
		local now = os.clock()
		for who, s in table.clone(states) do
			for _, one in S.rules.ended(s.list, now) do
				S.Ended:Fire(who, one.key)
			end
			if beat % 10 == 0 then
				for key, one in table.clone(s.list) do
					local heal = (S.kinds[key].heal or 0) * one.stacks
					if heal < 0 then
						S.Hurts(who, -heal, one.by, key)
					elseif heal > 0 then
						S.Heals(who, heal)
					end
				end
			end
			if next(s.list) or next(s.bonus) or s.walk or s.jump or s.told ~= "" or s.size ~= 1 then
				apply(who, s)
			end
		end
	end)
end
return S
